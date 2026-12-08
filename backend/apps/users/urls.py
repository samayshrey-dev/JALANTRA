from django.urls import path
from .views import (
    AdminUserDetailView,
    AdminUserListCreateView,
    LoginView,
    LogoutView,
    MeView,
    RefreshView,
    RegisterView,
)

urlpatterns = [
    path('login/', LoginView.as_view(), name='auth-login'),
    path('register/', RegisterView.as_view(), name='auth-register'),
    path('refresh/', RefreshView.as_view(), name='auth-refresh'),
    path('logout/', LogoutView.as_view(), name='auth-logout'),
    path('me/', MeView.as_view(), name='auth-me'),
    path('users/', AdminUserListCreateView.as_view(), name='auth-users-list'),
    path('users/<uuid:pk>/', AdminUserDetailView.as_view(), name='auth-users-detail'),
]
