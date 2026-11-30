from rest_framework import serializers
from .models import Breakdown
from .utils import haversine_distance

class BreakdownSerializer(serializers.ModelSerializer):
    distance_km = serializers.SerializerMethodField()
    payment = serializers.SerializerMethodField()
    rating = serializers.SerializerMethodField()
    client_username = serializers.CharField(source='client.username', read_only=True)
    client_first_name = serializers.CharField(source='client.first_name', read_only=True)
    client_last_name = serializers.CharField(source='client.last_name', read_only=True)
    client_full_name = serializers.SerializerMethodField()
    client_phone = serializers.SerializerMethodField()
    client_email = serializers.SerializerMethodField()
    mechanic_username = serializers.CharField(source='mechanic.username', read_only=True)
    client_nom = serializers.SerializerMethodField()
    panne_type = serializers.CharField(source='description', read_only=True)
    immatriculation = serializers.CharField(source='registration_number', read_only=True)
    distance = serializers.SerializerMethodField()
    statut = serializers.SerializerMethodField()

    class Meta:
        model = Breakdown
        fields = [
            'id', 'client', 'client_username', 'client_first_name', 'client_last_name',
            'client_full_name', 'client_phone', 'client_email', 'mechanic', 'mechanic_username',
            'registration_number', 'latitude', 'longitude', 'description',
            'status', 'distance_km', 'created_at', 'updated_at', 'payment', 'rating',
            # Alias de compatibilité
            'client_nom', 'panne_type', 'immatriculation', 'distance', 'statut'
        ]
        read_only_fields = ['id', 'client', 'mechanic', 'status', 'created_at', 'updated_at']

    def _contacts_visible(self, obj):
        """Une fois l'intervention close, seul le client lui-même voit encore ses contacts."""
        if obj.status not in ['COMPLETED', 'CANCELLED']:
            return True
        request = self.context.get('request')
        return bool(request and request.user.pk == obj.client_id)

    def get_client_phone(self, obj):
        return obj.client.telephone if self._contacts_visible(obj) else None

    def get_client_email(self, obj):
        return obj.client.email if self._contacts_visible(obj) else None

    def get_payment(self, obj):
        """Paiement de la panne, visible uniquement par le client qui doit le régler."""
        request = self.context.get('request')
        payment = getattr(obj, 'payment', None)
        if payment is None or not request or request.user.pk != obj.client_id:
            return None
        return {
            'id': payment.id,
            'status': payment.status,
            'total_amount': int(payment.total_amount),
            # Une demande a déjà été envoyée à PayGate
            'requested': bool(payment.paygate_tx_reference),
        }

    def get_rating(self, obj):
        evaluation = getattr(obj, 'evaluation', None)
        return evaluation.rating if evaluation else None

    def get_client_nom(self, obj):
        return self.get_client_full_name(obj)

    def get_distance(self, obj):
        d = self.get_distance_km(obj)
        return round(d, 1) if d is not None else None

    def get_statut(self, obj):
        return obj.status

    def get_client_full_name(self, obj):
        if obj.client:
            full = f"{obj.client.first_name} {obj.client.last_name}".strip()
            return full or obj.client.username
        return "Conducteur inconnu"

    def get_distance_km(self, obj):
        request = self.context.get('request')
        if request:
            lat = request.query_params.get('lat')
            lon = request.query_params.get('lon')
            if lat is not None and lon is not None:
                return haversine_distance(lat, lon, obj.latitude, obj.longitude)
        return None