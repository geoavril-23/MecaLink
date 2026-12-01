from django.db.models import Q
from rest_framework import mixins, viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import Breakdown
from .serializers import BreakdownSerializer
from .utils import haversine_distance


def listed(queryset):
    """Charge les personnes et le paiement en une fois, les plus récentes d'abord."""
    return queryset.select_related('client', 'mechanic', 'payment', 'evaluation').order_by('-created_at', '-id')

class BreakdownViewSet(mixins.CreateModelMixin, mixins.ListModelMixin,
                       mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """
    Pas de modification ni de suppression directe : une panne n'évolue que par ses actions
    (accepter, démarrer, terminer, annuler).
    """
    serializer_class = BreakdownSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        params = self.request.query_params
        if self.action == 'list':
            # Mission en cours du mécanicien
            if params.get('active') == 'true':
                return listed(Breakdown.objects.filter(mechanic=user, status__in=['ACCEPTED', 'IN_PROGRESS']))
            # Interventions terminées que le client doit encore payer
            if params.get('due') == 'true':
                return listed(Breakdown.objects.filter(client=user, status='COMPLETED', payment__status='PENDING'))

        if user.is_staff:
            return listed(Breakdown.objects.all())
        if getattr(user, 'role', '').upper() in ['MECANICIEN', 'MECHANIC']:
            # Pour accepter, la panne doit rester trouvable : l'action explique si elle est déjà prise
            if self.action in ['accept', 'statut']:
                return listed(Breakdown.objects.all())
            return listed(Breakdown.objects.filter(Q(status='PENDING') | Q(mechanic=user) | Q(client=user)))
        return listed(Breakdown.objects.filter(client=user))

    def paginated(self, items):
        page = self.paginate_queryset(items)
        return self.get_paginated_response(self.get_serializer(page, many=True).data)

    def perform_create(self, serializer):
        # Assigne automatiquement le client authentifié
        serializer.save(client=self.request.user)

    @action(detail=False, methods=['get'], url_path='history')
    def history(self, request):
        """
        Dépannages acceptés ou terminés de l'utilisateur connecté
        (en tant que client ou mécanicien), du plus récent au plus ancien.
        """
        breakdowns = listed(Breakdown.objects.filter(
            Q(client=request.user) | Q(mechanic=request.user),
            status__in=['ACCEPTED', 'COMPLETED']
        ))
        return self.paginated(breakdowns)

    @action(detail=False, methods=['get'], url_path='pending')
    def pending(self, request):
        """
        Récupère toutes les pannes en attente d'intervention.
        Filtre facultatif par rayon d'action (lat, lon, radius en km).
        """
        if getattr(request.user, 'role', '').upper() not in ['MECANICIEN', 'MECHANIC'] and not request.user.is_staff:
            return Response(
                {"error": "Seuls les mécaniciens peuvent consulter les demandes en attente."},
                status=status.HTTP_403_FORBIDDEN
            )

        pending_breakdowns = listed(Breakdown.objects.filter(status='PENDING'))

        lat = request.query_params.get('lat')
        lon = request.query_params.get('lon')
        radius = request.query_params.get('radius')

        if lat is not None and lon is not None:
            try:
                lat_f = float(lat)
                lon_f = float(lon)
                radius_f = float(radius) if radius is not None else None

                breakdowns_with_dist = []
                for b in pending_breakdowns:
                    dist = haversine_distance(lat_f, lon_f, b.latitude, b.longitude)
                    if dist is not None:
                        if radius_f is None or dist <= radius_f:
                            breakdowns_with_dist.append((dist, b))

                # Tri par distance croissante
                breakdowns_with_dist.sort(key=lambda x: x[0])
                pending_breakdowns = [b for dist, b in breakdowns_with_dist]
            except ValueError:
                pass

        return self.paginated(pending_breakdowns)

    @action(detail=True, methods=['patch', 'post'], url_path='accept')
    def accept(self, request, pk=None):
        breakdown = self.get_object()
        
        if getattr(request.user, 'role', '').upper() not in ['MECANICIEN', 'MECHANIC'] and not request.user.is_staff:
            return Response(
                {"error": "Seuls les mécaniciens peuvent accepter des pannes."},
                status=status.HTTP_403_FORBIDDEN
            )

        if breakdown.status != 'PENDING':
            return Response(
                {"error": "Cette panne a déjà été prise en charge ou annulée."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Assigne le mécanicien connecté et met à jour le statut
        breakdown.mechanic = request.user
        breakdown.status = 'ACCEPTED'
        breakdown.save()

        serializer = self.get_serializer(breakdown)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['patch', 'post', 'put'], url_path='statut')
    def statut(self, request, pk=None):
        """
        Endpoint supportant /api/demandes/{id}/statut/ avec { statut: 'ACCEPTEE' }
        """
        statut_param = request.data.get('statut') or request.data.get('status')
        if statut_param in ['ACCEPTEE', 'ACCEPTED']:
            return self.accept(request, pk)
        elif statut_param in ['EN_ROUTE', 'IN_PROGRESS']:
            return self.in_progress(request, pk)
        elif statut_param in ['TERMINEE', 'COMPLETED']:
            return self.complete(request, pk)
        elif statut_param in ['ANNULEE', 'CANCELLED']:
            return self.cancel(request, pk)

        return Response(
            {"error": f"Statut non reconnu : {statut_param}"},
            status=status.HTTP_400_BAD_REQUEST
        )

    @action(detail=True, methods=['patch', 'post'], url_path='in-progress')
    def in_progress(self, request, pk=None):
        breakdown = self.get_object()

        if breakdown.status != 'ACCEPTED':
            return Response(
                {"error": "La panne doit être dans l'état ACCEPTED pour passer en cours."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if breakdown.mechanic != request.user and not request.user.is_staff:
            return Response(
                {"error": "Vous n'êtes pas le mécanicien assigné à cette intervention."},
                status=status.HTTP_403_FORBIDDEN
            )

        breakdown.status = 'IN_PROGRESS'
        breakdown.save()

        serializer = self.get_serializer(breakdown)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['patch', 'post'], url_path='complete')
    def complete(self, request, pk=None):
        breakdown = self.get_object()

        if breakdown.status != 'IN_PROGRESS':
            return Response(
                {"error": "La panne doit être dans l'état IN_PROGRESS pour être terminée."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if breakdown.mechanic != request.user and not request.user.is_staff:
            return Response(
                {"error": "Vous n'êtes pas le mécanicien assigné à cette intervention."},
                status=status.HTTP_403_FORBIDDEN
            )

        breakdown.status = 'COMPLETED'
        breakdown.save()

        serializer = self.get_serializer(breakdown)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['patch', 'post'], url_path='cancel')
    def cancel(self, request, pk=None):
        breakdown = self.get_object()

        if breakdown.status == 'COMPLETED':
            return Response(
                {"error": "Impossible d'annuler une panne déjà terminée."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Seul le client, le mécanicien assigné ou un admin peut annuler
        if request.user != breakdown.client and request.user != breakdown.mechanic and not request.user.is_staff:
            return Response(
                {"error": "Vous n'avez pas l'autorisation d'annuler cette panne."},
                status=status.HTTP_403_FORBIDDEN
            )

        breakdown.status = 'CANCELLED'
        breakdown.save()

        serializer = self.get_serializer(breakdown)
        return Response(serializer.data, status=status.HTTP_200_OK)