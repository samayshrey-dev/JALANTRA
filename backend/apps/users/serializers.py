from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import User


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'role', 'organization', 'is_active', 'created_at')
        read_only_fields = ('id', 'username', 'role', 'is_active', 'created_at')


class RegisterSerializer(serializers.ModelSerializer):
    """Self-service registration strictly capped at `viewer` role (zero self-elevation)."""

    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ('username', 'email', 'password', 'organization')

    def validate_password(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        return User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=validated_data['password'],
            organization=validated_data.get('organization', ''),
            role='viewer',
        )


class ProfileUpdateSerializer(serializers.ModelSerializer):
    """Allows authenticated user to update organization/email only (role strictly read-only)."""

    class Meta:
        model = User
        fields = ('email', 'organization')


class AdminUserCreateSerializer(serializers.ModelSerializer):
    """Admin-only serializer for provisioning users with explicit initial role."""

    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'password', 'role', 'organization', 'is_active')
        read_only_fields = ('id',)

    def validate_password(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        return User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=validated_data['password'],
            role=validated_data.get('role', 'viewer'),
            organization=validated_data.get('organization', ''),
            is_active=validated_data.get('is_active', True),
        )


class AdminUserManageSerializer(serializers.ModelSerializer):
    """Admin-only role/status management serializer."""

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'role', 'organization', 'is_active', 'created_at')
        read_only_fields = ('id', 'username', 'created_at')


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField()


class JalnetraTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Issue JWT pair alongside serialized user role metadata."""

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['username'] = user.username
        token['role'] = user.role
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data['user'] = UserSerializer(self.user).data
        return data
