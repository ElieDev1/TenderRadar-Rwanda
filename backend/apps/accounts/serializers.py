from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from .models import User


def check_password_strength(password, user=None, field="password"):
    try:
        validate_password(password, user)
    except DjangoValidationError as exc:
        raise serializers.ValidationError({field: exc.messages}) from exc


class PasswordField(serializers.CharField):
    def __init__(self, **kwargs):
        # The upper bound keeps hashing cost predictable.
        super().__init__(write_only=True, trim_whitespace=False, max_length=128, **kwargs)


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["email", "full_name", "role", "created_at"]
        read_only_fields = ["email", "role", "created_at"]


class RegisterSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150)
    email = serializers.EmailField(max_length=254)
    password = PasswordField()
    role = serializers.ChoiceField(
        choices=[(role.value, role.label) for role in User.SELF_SERVICE_ROLES],
        default=User.Role.USER.value,
    )

    def validate(self, attrs):
        candidate = User(email=attrs["email"], full_name=attrs["full_name"])
        check_password_strength(attrs["password"], candidate)
        return attrs


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=254)
    password = PasswordField()


class EmailSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=254)


class VerifyEmailSerializer(serializers.Serializer):
    token = serializers.CharField(max_length=500)


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField(max_length=64)
    token = serializers.CharField(max_length=128)
    password = PasswordField()

    def validate(self, attrs):
        check_password_strength(attrs["password"])
        return attrs


class CurrentPasswordSerializer(serializers.Serializer):
    current_password = PasswordField()

    def validate_current_password(self, value):
        if not self.context["request"].user.check_password(value):
            raise serializers.ValidationError("Your current password is not correct.")
        return value


class PasswordChangeSerializer(CurrentPasswordSerializer):
    new_password = PasswordField()

    def validate(self, attrs):
        user = self.context["request"].user
        check_password_strength(attrs["new_password"], user, field="new_password")
        return attrs
