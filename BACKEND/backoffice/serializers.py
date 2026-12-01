from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from rest_framework import serializers
from breakdowns.models import Breakdown
from evaluations.models import Evaluation
from payments.models import Payment
from users.models import User, MechanicProfile
from .models import ContactMessage


def display_name(user):
    if user is None:
        return None
    return user.get_full_name().strip() or user.username


def check_password_strength(password, user=None):
    if len(password) < 8:
        raise serializers.ValidationError("Le mot de passe doit contenir au moins 8 caractères.")
    try:
        validate_password(password, user)
    except DjangoValidationError as error:
        raise serializers.ValidationError(error.messages)


class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'full_name', 'username', 'email', 'telephone', 'role', 'is_active', 'is_staff', 'date_joined']

    def get_full_name(self, obj):
        return display_name(obj)


class MechanicSerializer(serializers.ModelSerializer):
    """Création et modification d'un mécanicien : compte et profil ensemble."""
    first_name = serializers.CharField(max_length=150)
    last_name = serializers.CharField(max_length=150)
    telephone = serializers.CharField(max_length=30)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, required=False)
    specialite = serializers.CharField(max_length=100, source='mechanic_profile.specialite')
    garage_name = serializers.CharField(max_length=150, source='mechanic_profile.garage_name',
                                        required=False, allow_blank=True, allow_null=True)
    full_name = serializers.SerializerMethodField()
    has_position = serializers.SerializerMethodField()
    est_disponible = serializers.SerializerMethodField()
    rating = serializers.SerializerMethodField()
    missions = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = User
        fields = ['id', 'full_name', 'first_name', 'last_name', 'telephone', 'email', 'password', 'specialite',
                  'garage_name', 'is_active', 'has_position', 'est_disponible', 'rating', 'missions']
        read_only_fields = ['id', 'is_active']

    def to_representation(self, user):
        # Un ancien compte peut ne pas avoir de profil
        if not MechanicProfile.objects.filter(user=user).exists():
            user.mechanic_profile = MechanicProfile(user=user, specialite='', est_disponible=False)
        return super().to_representation(user)

    def get_full_name(self, obj):
        return display_name(obj)

    def get_has_position(self, obj):
        return obj.mechanic_profile.latitude is not None

    def get_est_disponible(self, obj):
        return obj.mechanic_profile.est_disponible

    def get_rating(self, obj):
        value = getattr(obj, 'rating_avg', None)
        return round(float(value), 1) if value is not None else None

    def _others(self):
        users = User.objects.all()
        return users.exclude(pk=self.instance.pk) if self.instance else users

    def validate_telephone(self, value):
        value = value.replace(' ', '')
        if self._others().filter(telephone=value).exists():
            raise serializers.ValidationError("Ce numéro est déjà utilisé par un autre compte.")
        return value

    def validate_email(self, value):
        value = value.lower()
        if self._others().filter(email__iexact=value).exists() or self._others().filter(username__iexact=value).exists():
            raise serializers.ValidationError("Cette adresse e-mail est déjà utilisée par un autre compte.")
        return value

    def validate(self, attrs):
        if self.instance is None:
            password = attrs.get('password')
            if not password:
                raise serializers.ValidationError({"password": "Le mot de passe est obligatoire."})
            candidate = User(username=attrs.get('email', ''), email=attrs.get('email', ''),
                             first_name=attrs.get('first_name', ''), last_name=attrs.get('last_name', ''))
            try:
                check_password_strength(password, candidate)
            except serializers.ValidationError as error:
                raise serializers.ValidationError({"password": error.detail})
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        profile = validated_data.pop('mechanic_profile')
        password = validated_data.pop('password')
        user = User.objects.create_user(
            username=validated_data['email'], password=password, role='MECANICIEN', **validated_data
        )
        MechanicProfile.objects.create(user=user, **profile)
        return user

    @transaction.atomic
    def update(self, user, validated_data):
        profile_data = validated_data.pop('mechanic_profile', {})
        validated_data.pop('password', None)  # changé uniquement par l'action dédiée
        email = validated_data.get('email')
        # L'identifiant suit l'e-mail quand les deux étaient identiques
        if email and user.username.lower() == (user.email or '').lower():
            user.username = email
        for field, value in validated_data.items():
            setattr(user, field, value)
        user.save()
        if profile_data:
            profile = MechanicProfile.objects.filter(user=user).first() or MechanicProfile(user=user, specialite='')
            for field, value in profile_data.items():
                setattr(profile, field, value)
            profile.save()
            user.mechanic_profile = profile
        return user


class BreakdownSerializer(serializers.ModelSerializer):
    client_name = serializers.SerializerMethodField()
    client_phone = serializers.CharField(source='client.telephone', read_only=True)
    mechanic_name = serializers.SerializerMethodField()

    class Meta:
        model = Breakdown
        fields = ['id', 'registration_number', 'description', 'status', 'created_at', 'latitude', 'longitude',
                  'client_name', 'client_phone', 'mechanic_name']

    def get_client_name(self, obj):
        return display_name(obj.client)

    def get_mechanic_name(self, obj):
        return display_name(obj.mechanic)


class PaymentSerializer(serializers.ModelSerializer):
    client_name = serializers.SerializerMethodField()
    mechanic_name = serializers.SerializerMethodField()
    mechanic_phone = serializers.SerializerMethodField()
    registration_number = serializers.CharField(source='breakdown.registration_number', read_only=True)
    requested = serializers.SerializerMethodField()

    class Meta:
        model = Payment
        fields = ['id', 'breakdown_id', 'registration_number', 'client_name', 'mechanic_name', 'mechanic_phone',
                  'total_amount', 'platform_commission', 'mechanic_payout', 'status', 'network', 'requested',
                  'transaction_reference', 'payout_at', 'payout_reference', 'created_at']

    def get_client_name(self, obj):
        return display_name(obj.user)

    def get_mechanic_name(self, obj):
        return display_name(obj.breakdown.mechanic)

    def get_mechanic_phone(self, obj):
        mechanic = obj.breakdown.mechanic
        return mechanic.telephone if mechanic else None

    def get_requested(self, obj):
        return bool(obj.paygate_tx_reference)


class ReviewSerializer(serializers.ModelSerializer):
    client_name = serializers.SerializerMethodField()
    mechanic_name = serializers.SerializerMethodField()

    class Meta:
        model = Evaluation
        fields = ['id', 'rating', 'comment', 'created_at', 'client_name', 'mechanic_name', 'breakdown_id']

    def get_client_name(self, obj):
        return display_name(obj.client)

    def get_mechanic_name(self, obj):
        return display_name(obj.mechanic)


class ContactMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ['id', 'full_name', 'email', 'subject', 'message', 'is_read', 'created_at']
        read_only_fields = ['id', 'is_read', 'created_at']
