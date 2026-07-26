"""Helpers for issuing JWTs and storing them in HttpOnly cookies for the web UI."""
from django.conf import settings
from rest_framework_simplejwt.tokens import RefreshToken


def tokens_for_user(user):
    """Return a fresh (access, refresh) string pair for the given user."""
    refresh = RefreshToken.for_user(user)
    return str(refresh.access_token), str(refresh)


def _access_max_age():
    return int(settings.SIMPLE_JWT['ACCESS_TOKEN_LIFETIME'].total_seconds())


def _refresh_max_age():
    return int(settings.SIMPLE_JWT['REFRESH_TOKEN_LIFETIME'].total_seconds())


def set_access_cookie(response, access_token):
    response.set_cookie(
        settings.JWT_AUTH_COOKIE,
        access_token,
        max_age=_access_max_age(),
        httponly=True,
        secure=settings.JWT_COOKIE_SECURE,
        samesite=settings.JWT_COOKIE_SAMESITE,
        path='/',
    )


def set_auth_cookies(response, access_token, refresh_token):
    """Attach both the access and refresh JWTs to the response as cookies."""
    set_access_cookie(response, access_token)
    response.set_cookie(
        settings.JWT_AUTH_REFRESH_COOKIE,
        refresh_token,
        max_age=_refresh_max_age(),
        httponly=True,
        secure=settings.JWT_COOKIE_SECURE,
        samesite=settings.JWT_COOKIE_SAMESITE,
        path='/',
    )


def clear_auth_cookies(response):
    response.delete_cookie(settings.JWT_AUTH_COOKIE, path='/')
    response.delete_cookie(settings.JWT_AUTH_REFRESH_COOKIE, path='/')
