"""Authenticate server-rendered (web) requests from a JWT stored in a cookie.

The REST API uses ``Authorization: Bearer <token>``. For the HTML site we keep
the same JWTs but carry them in HttpOnly cookies. This middleware reads the
access-token cookie, validates it, and sets ``request.user`` accordingly so the
existing ``@login_required`` views and ``{% if user.is_authenticated %}``
templates keep working without Django sessions.

If the access token has expired but a valid refresh-token cookie is present, a
new access token is minted transparently and written back to the response.

Django's own AuthenticationMiddleware still runs first, so the admin (which uses
sessions) is unaffected: this middleware only fills in an otherwise anonymous
``request.user``.
"""
from django.conf import settings
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.tokens import RefreshToken

_jwt_auth = JWTAuthentication()


class JWTAuthenticationMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        request._jwt_new_access = None

        # Don't override an already-authenticated user (e.g. admin via session).
        existing = getattr(request, 'user', None)
        if existing is None or not existing.is_authenticated:
            user = self._authenticate(request)
            if user is not None:
                request.user = user

        response = self.get_response(request)

        # If we refreshed the access token during this request, persist it.
        if getattr(request, '_jwt_new_access', None):
            # Imported lazily to avoid a circular import at settings-load time.
            from .jwt_utils import set_access_cookie
            set_access_cookie(response, request._jwt_new_access)

        return response

    def _authenticate(self, request):
        access = request.COOKIES.get(settings.JWT_AUTH_COOKIE)
        if access:
            try:
                validated = _jwt_auth.get_validated_token(access)
                return _jwt_auth.get_user(validated)
            except (InvalidToken, TokenError):
                pass  # fall through to refresh

        refresh = request.COOKIES.get(settings.JWT_AUTH_REFRESH_COOKIE)
        if refresh:
            try:
                new_access = str(RefreshToken(refresh).access_token)
                validated = _jwt_auth.get_validated_token(new_access)
                user = _jwt_auth.get_user(validated)
                request._jwt_new_access = new_access
                return user
            except (InvalidToken, TokenError):
                pass

        return None
