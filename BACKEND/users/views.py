from django.contrib.auth import get_user_model
from django.conf import settings
from rest_framework import status
from rest_framework.response import Response
import unicodedata
import uuid
from django.db.models import Avg, Count, Q
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests

from rest_framework_simplejwt.views import TokenObtainPairView

from MecaLink.pagination import FourPerPage, paginated_response
from .models import MechanicProfile
from .serializers import (
    UserRegistrationSerializer,
    UserProfileSerializer,
    MechanicProfileUpdateSerializer,
    MechanicListSerializer,
    MechanicDirectorySerializer,
    CustomTokenObtainPairSerializer
)

User = get_user_model()

class UserProfileView(APIView):
    """
    Consultation et mise à jour des informations de l'utilisateur connecté (ex: téléphone, nom, email).
    Accessible sur /api/users/profile/ et /api/users/me/
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserProfileSerializer(request.user)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request):
        return self.update_profile(request, partial=False)

    def patch(self, request):
        return self.update_profile(request, partial=True)

    def update_profile(self, request, partial=True):
        # Supporte à la fois "telephone", "phone" ou "phone_number" envoyé par le frontend
        data = request.data.copy()
        if 'phone' in data and 'telephone' not in data:
            data['telephone'] = data['phone']
        elif 'phone_number' in data and 'telephone' not in data:
            data['telephone'] = data['phone_number']

        serializer = UserProfileSerializer(request.user, data=data, partial=partial)
        if serializer.is_valid():
            serializer.save()
            return Response({
                "message": "Profil mis à jour avec succès !",
                "user": serializer.data
            }, status=status.HTTP_200_OK)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class CustomLoginView(TokenObtainPairView):
    """
    Connexion acceptant email, nom d'utilisateur ou téléphone.
    """
    serializer_class = CustomTokenObtainPairSerializer

class RegisterView(APIView):
    """
    Inscription d'un utilisateur (Usager ou Mécanicien)
    """
    def post(self, request):
        serializer = UserRegistrationSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(
                {
                    "message": "Compte créé avec succès !",
                    "user": serializer.data
                },
                status=status.HTTP_201_CREATED
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class GoogleAuthView(APIView):
    """
    Gestion unifiée de l'inscription et connexion via Google
    """
    def post(self, request):
        token = request.data.get('token')

        if not token:
            return Response({"error": "Token manquant"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # 1. Vérification du token Google
            id_info = id_token.verify_oauth2_token(
                token,
                google_requests.Request(),
                settings.GOOGLE_CLIENT_ID,
                clock_skew_in_seconds=10,
            )

            email = id_info.get('email')
            if not email:
                return Response({"error": "Email Google introuvable"}, status=status.HTTP_400_BAD_REQUEST)

            # 2. Récupération ou création de l'utilisateur (évite doublons email/username/telephone)
            user = User.objects.filter(Q(email__iexact=email) | Q(username__iexact=email)).first()
            if not user:
                user = User.objects.create_user(
                    username=email,
                    email=email,
                    first_name=id_info.get('given_name', ''),
                    last_name=id_info.get('family_name', ''),
                    telephone=f"g_{uuid.uuid4().hex[:14]}",
                )
                user.set_unusable_password()
                user.save()

            # 3. Génération des tokens JWT
            refresh = RefreshToken.for_user(user)

            return Response({
                'refresh': str(refresh),
                'access': str(refresh.access_token),
                'user': {
                    'id': user.id,
                    'email': user.email,
                    'username': user.username,
                    'first_name': user.first_name,
                    'last_name': user.last_name,
                    'full_name': user.display_name,
                    'telephone': user.telephone,
                    'role': getattr(user, 'role', 'USAGER'),
                    'is_staff': user.is_staff
                }
            }, status=status.HTTP_200_OK)

        except Exception as e:
            return Response(
                {"error": f"Jeton Google invalide: {str(e)}"},
                status=status.HTTP_400_BAD_REQUEST
            )

class MechanicProfileUpdateView(APIView):
    """
    Mise à jour du profil par le mécanicien connecté
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if getattr(request.user, 'role', '').upper() not in ['MECANICIEN', 'MECHANIC']:
            return Response(
                {"error": "Seuls les mécaniciens peuvent accéder à cette fonctionnalité."},
                status=status.HTTP_403_FORBIDDEN
            )

        profile = MechanicProfile.objects.filter(user=request.user).first()
        if profile is None:
            return Response(
                {"error": "Profil mécanicien introuvable."},
                status=status.HTTP_404_NOT_FOUND
            )

        return Response(MechanicProfileUpdateSerializer(profile).data, status=status.HTTP_200_OK)

    def put(self, request):
        if getattr(request.user, 'role', '').upper() not in ['MECANICIEN', 'MECHANIC']:
            return Response(
                {"error": "Seuls les mécaniciens peuvent accéder à cette fonctionnalité."},
                status=status.HTTP_403_FORBIDDEN
            )

        # Profil créé à la première mise à jour s'il n'existe pas encore
        profile = (MechanicProfile.objects.filter(user=request.user).first()
                   or MechanicProfile(user=request.user))

        serializer = MechanicProfileUpdateSerializer(profile, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response({
                "message": "Profil mis à jour avec succès !",
                "profile": serializer.data
            }, status=status.HTTP_200_OK)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class AvailableMechanicsListView(APIView):
    """
    Liste des mécaniciens disponibles pour les usagers
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        available_mechanics = MechanicProfile.objects.filter(
            est_disponible=True, user__is_active=True).select_related('user').order_by('id')
        return paginated_response(self, request, available_mechanics, MechanicListSerializer)


class MechanicDirectoryView(APIView):
    """
    Tous les mécaniciens avec contacts, position et note, 4 par page.
    ?lat=&lon= calcule les distances ; ?sort=all|distance|rating ; ?radius= (km, avec position).
    Tri et filtre sont appliqués à l'ensemble avant le découpage en pages.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        params = request.query_params
        try:
            position = (float(params['lat']), float(params['lon']))
        except (KeyError, ValueError):
            position = None
        try:
            radius = float(params['radius'])
        except (KeyError, ValueError):
            radius = None

        mechanics = (
            User.objects.filter(role__in=['MECANICIEN', 'MECHANIC'], is_active=True)
            .select_related('mechanic_profile')
            .annotate(
                rating_avg=Avg('received_evaluations__rating'),
                reviews_count=Count('received_evaluations'),
            )
            .order_by('id')
        )
        data = MechanicDirectorySerializer(mechanics, many=True, context={'position': position}).data

        if position and radius is not None:
            data = [m for m in data if m['distance_km'] is not None and m['distance_km'] <= radius]

        paginator = FourPerPage()
        page = paginator.paginate_queryset(sorted(data, key=directory_order(params.get('sort'))), request, view=self)
        return paginator.get_paginated_response(page)


def directory_order(sort):
    """Clé de tri de l'annuaire. Distance ou note inconnues : à la fin."""
    def name(m):
        plain = unicodedata.normalize('NFD', m['full_name']).encode('ascii', 'ignore').decode()
        return (plain.casefold(), m['id'])

    def distance(m):
        return (m['distance_km'] is None, m['distance_km'] or 0)

    if sort == 'distance':
        return lambda m: (distance(m), name(m))
    if sort == 'rating':
        return lambda m: (m['rating'] is None, -(m['rating'] or 0), -m['reviews_count'], distance(m), name(m))
    return name


class MechanicKPIView(APIView):
    """
    Retourne les KPIs réels du mécanicien connecté
    Gains du jour / semaine, nombre de missions complétées, et note moyenne
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from django.utils import timezone
        from datetime import timedelta
        from django.db.models import Sum, Avg
        from breakdowns.models import Breakdown
        from payments.models import Payment
        from evaluations.models import Evaluation

        user = request.user
        now = timezone.now()
        start_of_day = now.replace(hour=0, minute=0, second=0, microsecond=0)
        start_of_week = start_of_day - timedelta(days=start_of_day.weekday())

        # Missions terminées assignées à ce mécanicien
        completed_breakdowns = Breakdown.objects.filter(
            mechanic=user,
            status='COMPLETED'
        )
        total_completed = completed_breakdowns.count()

        # Gains du jour via payments
        today_payments = Payment.objects.filter(
            breakdown__mechanic=user,
            created_at__gte=start_of_day,
            status__in=['HELD_IN_ESCROW', 'RELEASED']
        )
        today_earnings = today_payments.aggregate(total=Sum('mechanic_payout'))['total'] or 0

        # Gains de la semaine
        week_payments = Payment.objects.filter(
            breakdown__mechanic=user,
            created_at__gte=start_of_week,
            status__in=['HELD_IN_ESCROW', 'RELEASED']
        )
        week_earnings = week_payments.aggregate(total=Sum('mechanic_payout'))['total'] or 0

        # Note moyenne basée sur les avis réels
        ratings_avg = Evaluation.objects.filter(mechanic=user).aggregate(avg=Avg('rating'))['avg']
        rating = round(float(ratings_avg), 1) if ratings_avg is not None else 0.0

        # Disponibilité actuelle
        is_available = True
        try:
            is_available = user.mechanic_profile.est_disponible
        except Exception:
            pass

        return Response({
            "today_earnings": int(today_earnings),
            "week_earnings": int(week_earnings),
            "completed_missions": total_completed,
            "rating": rating,
            "is_available": is_available
        }, status=status.HTTP_200_OK)


class ToggleAvailabilityView(APIView):
    """
    Bascule le statut En Ligne / Hors Ligne du mécanicien connecté
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            profile = request.user.mechanic_profile
            profile.est_disponible = not profile.est_disponible
            profile.save()
            return Response({
                "message": f"Statut mis à jour : {'En ligne' if profile.est_disponible else 'Hors ligne'}",
                "est_disponible": profile.est_disponible
            }, status=status.HTTP_200_OK)
        except MechanicProfile.DoesNotExist:
            return Response(
                {"error": "Profil mécanicien introuvable."},
                status=status.HTTP_404_NOT_FOUND
            )


class DemandesProchesView(APIView):
    """
    Retourne les demandes de dépannage en attente proches du mécanicien connecté
    Supporte /api/mecanicien/demandes-proches/
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from breakdowns.models import Breakdown
        from breakdowns.serializers import BreakdownSerializer

        # Récupère toutes les pannes en attente
        pending = Breakdown.objects.filter(status='PENDING').select_related(
            'client', 'mechanic', 'payment', 'evaluation').order_by('-created_at', '-id')
        return paginated_response(self, request, pending, BreakdownSerializer)