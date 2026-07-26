from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView, TokenVerifyView
from . import api_views

urlpatterns = [
    # Auth
    path('auth/register/', api_views.RegisterView.as_view(), name='api_register'),
    path('auth/login/', api_views.LoginView.as_view(), name='api_login'),
    path('auth/refresh/', TokenRefreshView.as_view(), name='api_token_refresh'),
    path('auth/verify/', TokenVerifyView.as_view(), name='api_token_verify'),
    path('auth/logout/', api_views.LogoutView.as_view(), name='api_logout'),
    path('me/', api_views.MeView.as_view(), name='api_me'),

    # Resources
    path('resources/', api_views.ResourceListCreateView.as_view(), name='api_resources'),
    path('resources/<int:pk>/', api_views.ResourceDetailView.as_view(), name='api_resource_detail'),
]
