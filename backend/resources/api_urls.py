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

    # Current user
    path('me/', api_views.MeView.as_view(), name='api_me'),

    # Public profiles
    path('users/<str:username>/', api_views.PublicProfileView.as_view(), name='api_user_profile'),

    # Subjects
    path('subjects/', api_views.SubjectListView.as_view(), name='api_subjects'),

    # Resources
    path('resources/', api_views.ResourceListCreateView.as_view(), name='api_resources'),
    path('resources/<int:pk>/', api_views.ResourceDetailView.as_view(), name='api_resource_detail'),
    path('resources/<int:pk>/like/', api_views.ToggleLikeView.as_view(), name='api_toggle_like'),
    path('resources/<int:pk>/verify/', api_views.ToggleVerifyView.as_view(), name='api_toggle_verify'),

    # Comments
    path('resources/<int:resource_pk>/comments/', api_views.CommentListCreateView.as_view(), name='api_comments'),
    path('comments/<int:pk>/', api_views.CommentDeleteView.as_view(), name='api_comment_delete'),
]
