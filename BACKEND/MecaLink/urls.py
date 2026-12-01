"""
URL configuration for MecaLink project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from backoffice.views import ContactView

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/admin/', include('backoffice.urls')),
    path('api/contact/', ContactView.as_view(), name='contact'),
    path('api/users/', include('users.urls')),
    path('api/vehicles/', include('vehicles.urls')),
    path('api/breakdowns/', include('breakdowns.urls')),
    path('api/payments/', include('payments.urls')),
    path('api/interventions/', include('interventions.urls')),
    path('api/evaluations/', include('evaluations.urls')),
    path('api/mecanicien/', include('users.urls')),
    path('api/profile/', include('users.urls')),
    path('api/me/', include('users.urls')),
    path('api/demandes/', include('breakdowns.urls')),
]