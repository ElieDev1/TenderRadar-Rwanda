from django.contrib.auth import authenticate, login, logout, update_session_auth_hash
from django.core.exceptions import ValidationError as DjangoValidationError
from django.middleware.csrf import get_token
from rest_framework import status
from rest_framework.exceptions import APIException, PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle
from rest_framework.views import APIView

from apps.common.throttling import AuthIPThrottle, EmailAccountThrottle, LoginAccountThrottle

from . import services
from .serializers import (
    CurrentPasswordSerializer,
    EmailSerializer,
    LoginSerializer,
    PasswordChangeSerializer,
    PasswordResetConfirmSerializer,
    RegisterSerializer,
    UserSerializer,
    VerifyEmailSerializer,
)


class InvalidLink(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    default_code = "invalid_link"
    default_detail = "This link is not valid or has expired."


class InvalidCredentials(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    default_code = "invalid_credentials"
    default_detail = "The email address or password is not correct."


class PublicAuthView(APIView):
    """Base for endpoints used while logged out."""

    permission_classes = [AllowAny]
    throttle_classes = [AuthIPThrottle]
    serializer_class = None

    def validated(self, request):
        serializer = self.serializer_class(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        return serializer.validated_data


class CsrfView(APIView):
    """Set the CSRF cookie. The frontend calls this before its first form submission."""

    permission_classes = [AllowAny]

    def get(self, request):
        get_token(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class RegisterView(PublicAuthView):
    throttle_classes = [AuthIPThrottle, EmailAccountThrottle]
    serializer_class = RegisterSerializer

    def post(self, request):
        services.register(**self.validated(request), request=request)
        return Response(status=status.HTTP_202_ACCEPTED)


class ResendVerificationView(PublicAuthView):
    throttle_classes = [AuthIPThrottle, EmailAccountThrottle]
    serializer_class = EmailSerializer

    def post(self, request):
        services.resend_verification(**self.validated(request))
        return Response(status=status.HTTP_202_ACCEPTED)


class VerifyEmailView(PublicAuthView):
    serializer_class = VerifyEmailSerializer

    def post(self, request):
        if not services.verify_email(**self.validated(request), request=request):
            raise InvalidLink
        return Response(status=status.HTTP_204_NO_CONTENT)


class LoginView(PublicAuthView):
    throttle_classes = [AuthIPThrottle, LoginAccountThrottle]
    serializer_class = LoginSerializer

    def post(self, request):
        data = self.validated(request)
        user = authenticate(request, username=data["email"], password=data["password"])
        if user is None:
            raise InvalidCredentials
        if not user.is_email_verified:
            raise PermissionDenied(
                "Confirm your email address before logging in.", code="email_not_verified"
            )
        login(request, user)
        return Response(UserSerializer(user).data)


class LogoutView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        serializer = UserSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class PasswordResetView(PublicAuthView):
    throttle_classes = [AuthIPThrottle, EmailAccountThrottle]
    serializer_class = EmailSerializer

    def post(self, request):
        services.request_password_reset(**self.validated(request))
        return Response(status=status.HTTP_202_ACCEPTED)


class PasswordResetConfirmView(PublicAuthView):
    serializer_class = PasswordResetConfirmSerializer

    def post(self, request):
        if not services.reset_password(**self.validated(request), request=request):
            raise InvalidLink
        return Response(status=status.HTTP_204_NO_CONTENT)


class PasswordChangeThrottle(UserRateThrottle):
    """A stolen session must not allow unlimited guesses at the current password."""

    scope = "login_account"


class PasswordChangeView(APIView):
    throttle_classes = [PasswordChangeThrottle]

    def post(self, request):
        serializer = PasswordChangeSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        services.set_password(
            request.user,
            serializer.validated_data["new_password"],
            action="user.password_changed",
            request=request,
        )
        update_session_auth_hash(request, request.user)  # Keep this device logged in.
        return Response(status=status.HTTP_204_NO_CONTENT)


class DeleteAccountView(APIView):
    throttle_classes = [PasswordChangeThrottle]

    def post(self, request):
        serializer = CurrentPasswordSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = request.user
        try:
            services.delete_account(user, request)
        except DjangoValidationError as exc:
            raise ValidationError(exc.messages) from exc
        logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)
