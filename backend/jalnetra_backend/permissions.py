"""Shared DRF permissions respecting demo vs. strict auth configuration."""
from django.conf import settings
from rest_framework.permissions import BasePermission


class AnalystOrDemoWritePermission(BasePermission):
    """Allow analyst/admin roles, or allow dev demo writes only when explicitly configured."""

    def has_permission(self, request, view):
        if settings.JALNETRA_CONFIG.get('ALLOW_DEMO_PUBLIC_WRITES', False):
            return True
        user = getattr(request, 'user', None)
        return bool(
            user
            and user.is_authenticated
            and getattr(user, 'role', 'viewer') in ('analyst', 'admin')
        )
