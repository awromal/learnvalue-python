from django.urls import path
from . import views

urlpatterns = [
    path('', views.home_view, name='home'),
    path('login/', views.login_view, name='login'),
    path('register/', views.register_view, name='register'),
    path('logout/', views.logout_view, name='logout'),
    path('resource/new/', views.resource_create, name='resource_create'),
    path('resource/<int:pk>/', views.resource_detail, name='resource_detail'),
    path('resource/<int:pk>/edit/', views.resource_edit, name='resource_edit'),
    path('resource/<int:pk>/delete/', views.resource_delete, name='resource_delete'),
    path('resource/<int:pk>/like/', views.toggle_like, name='toggle_like'),
    path('profile/', views.profile_view, name='profile'),
    path('profile/edit/', views.profile_edit, name='profile_edit'),
    path('profile/<str:username>/', views.profile_view, name='user_profile'),
    path('comment/<int:pk>/delete/', views.delete_comment, name='delete_comment'),
]
