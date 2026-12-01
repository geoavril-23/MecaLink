from django.urls import path
from . import views

urlpatterns = [
    path('overview/', views.OverviewView.as_view(), name='admin-overview'),
    path('users/', views.UserListView.as_view(), name='admin-users'),
    path('users/<int:pk>/active/', views.UserActiveView.as_view(), name='admin-user-active'),
    path('mechanics/', views.MechanicListView.as_view(), name='admin-mechanics'),
    path('mechanics/<int:pk>/', views.MechanicDetailView.as_view(), name='admin-mechanic-detail'),
    path('mechanics/<int:pk>/password/', views.MechanicPasswordView.as_view(), name='admin-mechanic-password'),
    path('breakdowns/', views.BreakdownListView.as_view(), name='admin-breakdowns'),
    path('payments/', views.PaymentListView.as_view(), name='admin-payments'),
    path('payments/<int:pk>/payout/', views.PaymentPayoutView.as_view(), name='admin-payment-payout'),
    path('reviews/', views.ReviewListView.as_view(), name='admin-reviews'),
    path('messages/', views.MessageListView.as_view(), name='admin-messages'),
    path('messages/<int:pk>/read/', views.MessageReadView.as_view(), name='admin-message-read'),
]
