"""API du panneau administrateur. Toutes les vues, sauf le contact public, exigent un compte « équipe »."""
from django.db.models import Avg, Count, Q, Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView

from breakdowns.models import Breakdown
from evaluations.models import Evaluation
from payments.models import Payment
from users.models import User, MechanicProfile
from .models import ContactMessage
from .serializers import (
    BreakdownSerializer, ContactMessageSerializer, MechanicSerializer, PaymentSerializer,
    ReviewSerializer, UserSerializer, check_password_strength
)

MECHANIC_ROLES = ['MECANICIEN', 'MECHANIC']
PAID = ['RELEASED', 'HELD_IN_ESCROW']


class TenPerPage(PageNumberPagination):
    page_size = 10


class AdminList(generics.ListAPIView):
    permission_classes = [IsAdminUser]
    pagination_class = TenPerPage
    search_fields_lookup = []

    def searched(self, queryset):
        """Chaque mot saisi doit se trouver dans au moins un des champs de recherche."""
        for word in self.request.query_params.get('search', '').split():
            condition = Q()
            for field in self.search_fields_lookup:
                condition |= Q(**{f'{field}__icontains': word})
            queryset = queryset.filter(condition)
        return queryset


class OverviewView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        users = {'USAGER': 0, 'MECANICIEN': 0, 'ADMINISTRATEUR': 0}
        for row in User.objects.filter(is_active=True).values('role').annotate(total=Count('id')):
            role = 'MECANICIEN' if row['role'] in MECHANIC_ROLES else row['role']
            users[role] = users.get(role, 0) + row['total']

        breakdowns = {code: 0 for code, _ in Breakdown.STATUS_CHOICES}
        for row in Breakdown.objects.values('status').annotate(total=Count('id')):
            breakdowns[row['status']] = row['total']

        money = Payment.objects.filter(status__in=PAID).aggregate(
            collected=Sum('total_amount'), commission=Sum('platform_commission'))
        due = Payment.objects.filter(status='RELEASED', payout_at__isnull=True).aggregate(
            total=Sum('mechanic_payout'))['total']
        recent = Breakdown.objects.select_related('client', 'mechanic').order_by('-created_at', '-id')[:5]

        return Response({
            'users': users,
            'mechanics_available': MechanicProfile.objects.filter(
                est_disponible=True, user__is_active=True, user__role__in=MECHANIC_ROLES).count(),
            'breakdowns': breakdowns,
            'collected': int(money['collected'] or 0),
            'commission': int(money['commission'] or 0),
            'to_pay_out': int(due or 0),
            'unread_messages': ContactMessage.objects.filter(is_read=False).count(),
            'recent': BreakdownSerializer(recent, many=True).data,
        })


class UserListView(AdminList):
    serializer_class = UserSerializer
    search_fields_lookup = ['first_name', 'last_name', 'username', 'email', 'telephone']

    def get_queryset(self):
        queryset = User.objects.order_by('-date_joined', '-id')
        role = self.request.query_params.get('role')
        if role:
            queryset = queryset.filter(role__in=MECHANIC_ROLES if role == 'MECANICIEN' else [role])
        active = self.request.query_params.get('active')
        if active in ['true', 'false']:
            queryset = queryset.filter(is_active=active == 'true')
        return self.searched(queryset)


class UserActiveView(APIView):
    """Désactive ou réactive un compte. Rien n'est supprimé."""
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        user = get_object_or_404(User, pk=pk)
        active = request.data.get('active')
        if not isinstance(active, bool):
            return Response({"error": "La valeur « active » (vrai ou faux) est requise."}, status=status.HTTP_400_BAD_REQUEST)
        if user.pk == request.user.pk and not active:
            return Response({"error": "Vous ne pouvez pas désactiver votre propre compte."}, status=status.HTTP_400_BAD_REQUEST)
        user.is_active = active
        user.save(update_fields=['is_active'])
        return Response(UserSerializer(user).data)


def mechanics():
    return (
        User.objects.filter(role__in=MECHANIC_ROLES)
        .select_related('mechanic_profile')
        .annotate(
            rating_avg=Avg('received_evaluations__rating'),
            missions=Count('mechanic_breakdowns', filter=Q(mechanic_breakdowns__status='COMPLETED'), distinct=True),
        )
        .order_by('-date_joined', '-id')
    )


class MechanicListView(AdminList, generics.CreateAPIView):
    serializer_class = MechanicSerializer
    search_fields_lookup = ['first_name', 'last_name', 'email', 'telephone',
                            'mechanic_profile__specialite', 'mechanic_profile__garage_name']

    def get_queryset(self):
        return self.searched(mechanics())


class MechanicDetailView(generics.UpdateAPIView):
    permission_classes = [IsAdminUser]
    serializer_class = MechanicSerializer
    http_method_names = ['patch', 'options']

    def get_queryset(self):
        return User.objects.filter(role__in=MECHANIC_ROLES)


class MechanicPasswordView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        user = get_object_or_404(User, pk=pk, role__in=MECHANIC_ROLES, is_staff=False)
        password = str(request.data.get('password') or '')
        check_password_strength(password, user)
        user.set_password(password)
        user.save(update_fields=['password'])
        return Response({"message": "Nouveau mot de passe enregistré."})


class BreakdownListView(AdminList):
    serializer_class = BreakdownSerializer
    search_fields_lookup = ['registration_number', 'description', 'client__first_name', 'client__last_name',
                            'client__username', 'mechanic__first_name', 'mechanic__last_name', 'mechanic__username']

    def get_queryset(self):
        queryset = Breakdown.objects.select_related('client', 'mechanic').order_by('-created_at', '-id')
        state = self.request.query_params.get('status')
        if state:
            queryset = queryset.filter(status=state)
        return self.searched(queryset)


class PaymentListView(AdminList):
    serializer_class = PaymentSerializer
    search_fields_lookup = ['breakdown__registration_number', 'user__username', 'user__first_name',
                            'breakdown__mechanic__username', 'transaction_reference', 'payout_reference']

    def get_queryset(self):
        queryset = Payment.objects.select_related('user', 'breakdown', 'breakdown__mechanic').order_by('-created_at', '-id')
        state = self.request.query_params.get('status')
        if state == 'TO_PAY_OUT':
            queryset = queryset.filter(status='RELEASED', payout_at__isnull=True)
        elif state:
            queryset = queryset.filter(status=state)
        return self.searched(queryset)


class PaymentPayoutView(APIView):
    """Note que la part du mécanicien lui a été envoyée (à la main, hors de la plateforme)."""
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        payment = get_object_or_404(Payment, pk=pk)
        reference = str(request.data.get('reference') or '').strip()[:100]
        if not reference:
            return Response({"error": "Indiquez la référence de l'envoi."}, status=status.HTTP_400_BAD_REQUEST)
        # Mise à jour conditionnelle : un reversement ne peut être noté qu'une fois
        updated = Payment.objects.filter(pk=pk, status='RELEASED', payout_at__isnull=True).update(
            payout_at=timezone.now(), payout_reference=reference)
        if not updated:
            return Response(
                {"error": "Seul un paiement reçu et pas encore reversé peut être marqué comme reversé."},
                status=status.HTTP_400_BAD_REQUEST
            )
        payment.refresh_from_db()
        return Response(PaymentSerializer(payment).data)


class ReviewListView(AdminList):
    serializer_class = ReviewSerializer
    search_fields_lookup = ['comment', 'client__username', 'client__first_name',
                            'mechanic__username', 'mechanic__first_name']

    def get_queryset(self):
        return self.searched(Evaluation.objects.select_related('client', 'mechanic').order_by('-created_at', '-id'))


class MessageListView(AdminList):
    serializer_class = ContactMessageSerializer
    search_fields_lookup = ['full_name', 'email', 'subject', 'message']

    def get_queryset(self):
        queryset = ContactMessage.objects.all()
        if self.request.query_params.get('unread') == 'true':
            queryset = queryset.filter(is_read=False)
        return self.searched(queryset)


class MessageReadView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        message = get_object_or_404(ContactMessage, pk=pk)
        message.is_read = True
        message.save(update_fields=['is_read'])
        return Response(ContactMessageSerializer(message).data)


class ContactThrottle(AnonRateThrottle):
    rate = '5/hour'


class ContactView(generics.CreateAPIView):
    """Formulaire de contact public."""
    authentication_classes = []  # un jeton expiré ne doit pas bloquer un visiteur
    permission_classes = [AllowAny]
    throttle_classes = [ContactThrottle]
    serializer_class = ContactMessageSerializer
