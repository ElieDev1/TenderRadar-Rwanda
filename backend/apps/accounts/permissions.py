from rest_framework.permissions import BasePermission

from .models import User


class HasRole(BasePermission):
    role = None

    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == self.role


class IsAdministrator(HasRole):
    role = User.Role.ADMIN


class IsOrganizationAccount(HasRole):
    role = User.Role.ORGANIZATION
