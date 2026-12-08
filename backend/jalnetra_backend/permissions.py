"""Shared DRF permissions implementing viewer, analyst, and admin RBAC."""
from django.conf import settings
from rest_framework.permissions import BasePermission


def _is_authenticated_with_role(user, allowed_roles):
    if not user or not user.is_authenticated or not user.is_active:
        return False
    if getattr(user, 'is_superuser', False):
        return True
    return getattr(user, 'role', 'viewer') in allowed_roles


class IsAdminRole(BasePermission):
    """Strictly require an authenticated active Admin (or superuser) regardless of demo settings."""

    message = 'Administrator role is required to perform this operation.'

    def has_permission(self, request, view):
        return _is_authenticated_with_role(getattr(request, 'user', None), {'admin'})


class IsAnalystOrAdmin(BasePermission):
    """Strictly require an authenticated active Analyst or Admin."""

    message = 'Analyst or Administrator role is required to modify operational data.'

    def has_permission(self, request, view):
        return _is_authenticated_with_role(getattr(request, 'user', None), {'analyst', 'admin'})


class AnalystOrDemoWritePermission(BasePermission):
    """
    Allow analyst/admin roles on operational writes.
    - Authenticated `viewer` accounts are ALWAYS denied writes (403 Forbidden).
    - Anonymous requests are denied (401/403) when ALLOW_DEMO_PUBLIC_WRITES is false,
      and allowed only when ALLOW_DEMO_PUBLIC_WRITES=true for pre-auth demo evaluation.
    """

    message = 'Read-only viewer accounts cannot modify alerts or execute predictions.'

    def has_permission(self, request, view):
        user = getattr(request, 'user', None)
        if user and user.is_authenticated:
            return _is_authenticated_with_role(user, {'analyst', 'admin'})
        return bool(settings.JALNETRA_CONFIG.get('ALLOW_DEMO_PUBLIC_WRITES', False))
