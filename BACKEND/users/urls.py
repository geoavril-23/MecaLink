from django.urls import path
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)
from .views import (
    RegisterView,
    CustomLoginView,
    UserProfileView,
    MechanicProfileUpdateView,
    AvailableMechanicsListView,
    MechanicDirectoryView,
    GoogleAuthView,
    MechanicKPIView,
    ToggleAvailabilityView,
    DemandesProchesView,
)

urlpatterns = [
    # Authentification & Comptes
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', CustomLoginView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('auth/google/', GoogleAuthView.as_view(), name='google_auth'),
    path('profile/', UserProfileView.as_view(), name='user_profile'),
    path('me/', UserProfileView.as_view(), name='user_me'),

    # Profil & Liste Mécaniciens
    path('mechanic/profile/', MechanicProfileUpdateView.as_view(), name='mechanic_profile_update'),
    path('mechanics/', MechanicDirectoryView.as_view(), name='mechanic_directory'),
    path('mechanics/available/', AvailableMechanicsListView.as_view(), name='available_mechanics_list'),
    path('mechanic/kpis/', MechanicKPIView.as_view(), name='mechanic_kpis'),
    path('kpis/', MechanicKPIView.as_view(), name='mechanic_kpis_alias'),
    path('mechanic/toggle-availability/', ToggleAvailabilityView.as_view(), name='mechanic_toggle_availability'),
    path('toggle-availability/', ToggleAvailabilityView.as_view(), name='mechanic_toggle_availability_alias'),
    path('demandes-proches/', DemandesProchesView.as_view(), name='demandes_proches'),
]