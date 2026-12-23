from rest_framework.authentication import SessionAuthentication


class CsrfSessionAuthentication(SessionAuthentication):
    """Session authentication that checks CSRF on every unsafe request.

    DRF only checks it for logged-in users, which leaves login and registration
    open to cross-site submission.
    """

    def authenticate(self, request):
        self.enforce_csrf(request)
        return super().authenticate(request)

    def authenticate_header(self, request):
        # Makes DRF answer 401 instead of 403 when no one is logged in.
        return "Session"
