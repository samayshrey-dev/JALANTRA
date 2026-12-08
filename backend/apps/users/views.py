from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from jalnetra_backend.exceptions import api_error_response
from jalnetra_backend.pagination import JalnetraPagination
from jalnetra_backend.permissions import IsAdminRole
from .models import User
from .serializers import (
    AdminUserCreateSerializer,
    AdminUserManageSerializer,
    JalnetraTokenObtainPairSerializer,
    LogoutSerializer,
    ProfileUpdateSerializer,
    RegisterSerializer,
    UserSerializer,
)


class LoginView(TokenObtainPairView):
    permission_classes = [AllowAny]
    serializer_class = JalnetraTokenObtainPairSerializer


class RefreshView(TokenRefreshView):
    permission_classes = [AllowAny]


class RegisterView(APIView):
    """Self-registration endpoint creating read-only `viewer` accounts safely."""

    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = JalnetraTokenObtainPairSerializer.get_token(user)
        return Response(
            {
                'user': UserSerializer(user).data,
                'refresh': str(refresh),
                'access': str(refresh.access_token),
            },
            status=status.HTTP_201_CREATED,
        )


class LogoutView(APIView):
    """Invalidate refresh token on logout via SimpleJWT blacklist."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            token = RefreshToken(serializer.validated_data['refresh'])
            token.blacklist()
        except TokenError:
            return api_error_response(
                'validation_error',
                'Invalid or expired refresh token.',
                {'refresh': ['Could not blacklist supplied refresh token.']},
            )
        return Response({'detail': 'Logged out cleanly.'}, status=status.HTTP_200_OK)


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        if 'role' in request.data or 'is_superuser' in request.data or 'is_staff' in request.data:
            return api_error_response(
                'permission_denied',
                'Users cannot modify their own role or privilege flags.',
                http_status=status.HTTP_403_FORBIDDEN,
            )
        serializer = ProfileUpdateSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(UserSerializer(request.user).data)


class AdminUserListCreateView(APIView):
    """Admin-only user directory and user creation with explicit RBAC role assignment."""

    permission_classes = [IsAdminRole]
    pagination_class = JalnetraPagination

    def get(self, request):
        role_filter = request.query_params.get('role')
        qs = User.objects.all().order_by('username')
        if role_filter and role_filter != 'all':
            if role_filter not in ('admin', 'analyst', 'viewer'):
                return api_error_response(
                    'validation_error',
                    'Invalid role filter.',
                    {'role': ['Expected admin, analyst, or viewer.']},
                )
            qs = qs.filter(role=role_filter)

        paginator = self.pagination_class()
        page_users = paginator.paginate_queryset(qs, request, view=self)
        return paginator.get_paginated_envelope(
            UserSerializer(page_users, many=True).data,
            extra_metadata={'roles': ['admin', 'analyst', 'viewer']},
        )

    def post(self, request):
        serializer = AdminUserCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class AdminUserDetailView(APIView):
    """Admin-only single-user role and activation management."""

    permission_classes = [IsAdminRole]

    def get(self, request, pk):
        try:
            user = User.objects.get(pk=pk)
        except (User.DoesNotExist, ValueError):
            return api_error_response(
                'not_found',
                'User not found.',
                http_status=status.HTTP_404_NOT_FOUND,
            )
        return Response(UserSerializer(user).data)

    def patch(self, request, pk):
        try:
            user = User.objects.get(pk=pk)
        except (User.DoesNotExist, ValueError):
            return api_error_response(
                'not_found',
                'User not found.',
                http_status=status.HTTP_404_NOT_FOUND,
            )

        # Prevent self-lockout / self-demotion by active admin
        if user.pk == request.user.pk:
            if request.data.get('is_active') is False or (
                'role' in request.data and request.data.get('role') != 'admin'
            ):
                return api_error_response(
                    'validation_error',
                    'Administrators cannot demote or deactivate their own active account.',
                    {'role': ['Self-demotion or self-deactivation is blocked.']},
                )

        serializer = AdminUserManageSerializer(user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(UserSerializer(user).data)
