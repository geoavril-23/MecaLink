from django.db import models
from rest_framework import serializers
from rest_framework.validators import UniqueValidator
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from breakdowns.utils import haversine_distance
from .models import User, MechanicProfile


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Serializer de connexion multi-identifiant tolérant (email, username, téléphone).
    Génère directement les tokens JWT et renvoie le profil utilisateur.
    """
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['email'] = serializers.CharField(required=False, allow_blank=True)
        self.fields['username'] = serializers.CharField(required=False, allow_blank=True)
        self.fields['password'] = serializers.CharField(required=True)

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['email'] = user.email
        token['role'] = getattr(user, 'role', '')
        return token

    def validate(self, attrs):
        identifier = (
            attrs.get('email') 
            or attrs.get('username') 
            or self.initial_data.get('email') 
            or self.initial_data.get('username')
        )
        password = attrs.get('password')

        if not identifier or not password:
            raise serializers.ValidationError({"detail": "Identifiant et mot de passe requis."})

        # Nettoyage de l'identifiant
        clean_identifier = str(identifier).strip()

        # Recherche de l'utilisateur par email, nom d'utilisateur ou téléphone
        user = User.objects.filter(
            models.Q(email__iexact=clean_identifier) | 
            models.Q(username__iexact=clean_identifier) |
            models.Q(telephone=clean_identifier)
        ).first()

        if user and user.check_password(password):
            if not user.is_active:
                raise serializers.ValidationError({"detail": "Ce compte est désactivé."})

            refresh = self.get_token(user)
            data = {
                'refresh': str(refresh),
                'access': str(refresh.access_token),
                'user': {
                    "id": user.id,
                    "email": user.email,
                    "username": user.username,
                    "first_name": user.first_name,
                    "last_name": user.last_name,
                    "full_name": f"{user.first_name} {user.last_name}".strip() or user.username,
                    "telephone": user.telephone,
                    "role": getattr(user, 'role', 'USAGER')
                }
            }
            return data

        raise serializers.ValidationError({"detail": "Identifiants invalides."})


class UserProfileSerializer(serializers.ModelSerializer):
    """
    Serializer pour la consultation et mise à jour du profil utilisateur (téléphone, etc.)
    """
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'telephone', 'role']
        read_only_fields = ['id', 'username', 'role']

    def validate_telephone(self, value):
        user = self.instance
        if value:
            # Vérifier si un autre utilisateur a déjà ce numéro
            qs = User.objects.filter(telephone=value)
            if user:
                qs = qs.exclude(pk=user.pk)
            if qs.exists():
                raise serializers.ValidationError("Ce numéro de téléphone est déjà utilisé par un autre compte.")
        return value


class MechanicProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = MechanicProfile
        fields = ['specialite', 'garage_name', 'latitude', 'longitude', 'est_disponible']


class UserRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    
    username = serializers.CharField(
        validators=[
            UniqueValidator(
                queryset=User.objects.all(), 
                message="Ce nom d'utilisateur existe déjà."
            )
        ]
    )
    telephone = serializers.CharField(
        required=False,
        allow_null=True,
        allow_blank=True,
        validators=[
            UniqueValidator(
                queryset=User.objects.all(), 
                message="Ce numéro de téléphone est déjà utilisé."
            )
        ]
    )
    
    mechanic_profile = MechanicProfileSerializer(required=False)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'telephone', 'role', 'password', 'first_name', 'last_name', 'mechanic_profile']

    def create(self, validated_data):
        profile_data = validated_data.pop('mechanic_profile', None)
        full_name = self.initial_data.get('full_name', '').strip()
        first_name = validated_data.get('first_name', '')
        last_name = validated_data.get('last_name', '')

        if full_name and not (first_name or last_name):
            parts = full_name.split(' ', 1)
            first_name = parts[0]
            last_name = parts[1] if len(parts) > 1 else ''

        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data.get('email', ''),
            telephone=validated_data.get('telephone', None),
            role=validated_data.get('role', User.ROLE_CHOICES[0][0]),
            first_name=first_name,
            last_name=last_name,
            password=validated_data['password']
        )

        if user.role in ['MECANICIEN', 'MECHANIC'] and profile_data:
            MechanicProfile.objects.create(user=user, **profile_data)

        return user


class MechanicProfileUpdateSerializer(serializers.ModelSerializer):
    latitude = serializers.FloatField(required=False, allow_null=True, min_value=-90, max_value=90)
    longitude = serializers.FloatField(required=False, allow_null=True, min_value=-180, max_value=180)

    class Meta:
        model = MechanicProfile
        fields = ['specialite', 'garage_name', 'latitude', 'longitude', 'est_disponible']


class MechanicListSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username')
    telephone = serializers.CharField(source='user.telephone')
    email = serializers.CharField(source='user.email')

    class Meta:
        model = MechanicProfile
        fields = ['id', 'username', 'telephone', 'email', 'specialite', 'garage_name', 'latitude', 'longitude', 'est_disponible']


class MechanicDirectorySerializer(serializers.ModelSerializer):
    """
    Fiche publique d'un mécanicien pour les usagers (contacts, position, note, distance).
    Le profil peut ne pas exister : les champs correspondants sont alors vides.
    """
    full_name = serializers.SerializerMethodField()
    specialite = serializers.SerializerMethodField()
    garage_name = serializers.SerializerMethodField()
    latitude = serializers.SerializerMethodField()
    longitude = serializers.SerializerMethodField()
    est_disponible = serializers.SerializerMethodField()
    rating = serializers.SerializerMethodField()
    reviews_count = serializers.IntegerField(read_only=True)
    distance_km = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'username', 'full_name', 'telephone', 'email', 'specialite', 'garage_name',
            'latitude', 'longitude', 'est_disponible', 'rating', 'reviews_count', 'distance_km'
        ]

    def _profile(self, obj):
        return getattr(obj, 'mechanic_profile', None)

    def get_full_name(self, obj):
        return obj.get_full_name().strip() or obj.username

    def get_specialite(self, obj):
        return getattr(self._profile(obj), 'specialite', None) or ''

    def get_garage_name(self, obj):
        return getattr(self._profile(obj), 'garage_name', None) or ''

    def get_latitude(self, obj):
        return getattr(self._profile(obj), 'latitude', None)

    def get_longitude(self, obj):
        return getattr(self._profile(obj), 'longitude', None)

    def get_est_disponible(self, obj):
        profile = self._profile(obj)
        return bool(profile and profile.est_disponible)

    def get_rating(self, obj):
        return round(float(obj.rating_avg), 1) if obj.rating_avg is not None else None

    def get_distance_km(self, obj):
        position = self.context.get('position')
        if not position:
            return None
        return haversine_distance(*position, self.get_latitude(obj), self.get_longitude(obj))
