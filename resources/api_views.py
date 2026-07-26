"""JWT-authenticated REST API endpoints (Authorization: Bearer <token>)."""
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import Resource
from .serializers import (
    MyTokenObtainPairSerializer,
    RegisterSerializer,
    ResourceSerializer,
    UserSerializer,
)


class LoginView(TokenObtainPairView):
    """POST username/password -> {access, refresh, user}."""
    serializer_class = MyTokenObtainPairSerializer


class RegisterView(generics.CreateAPIView):
    """POST new account -> {user, access, refresh}."""
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                'user': UserSerializer(user).data,
                'refresh': str(refresh),
                'access': str(refresh.access_token),
            },
            status=status.HTTP_201_CREATED,
        )


class LogoutView(APIView):
    """POST {refresh} -> blacklist the refresh token.

    Open to any caller: logging out only needs the refresh token, and should
    work even if the access token has already expired.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        refresh = request.data.get('refresh')
        if not refresh:
            return Response({'detail': 'refresh token required'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            RefreshToken(refresh).blacklist()
        except Exception:
            return Response({'detail': 'invalid token'}, status=status.HTTP_400_BAD_REQUEST)
        return Response(status=status.HTTP_205_RESET_CONTENT)


class MeView(generics.RetrieveUpdateAPIView):
    """GET/PATCH the authenticated user's own profile."""
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user


class ResourceListCreateView(generics.ListCreateAPIView):
    serializer_class = ResourceSerializer

    def get_queryset(self):
        qs = Resource.objects.select_related('uploaded_by', 'subject')
        subject = self.request.query_params.get('subject')
        rtype = self.request.query_params.get('type')
        q = self.request.query_params.get('q')
        if subject:
            qs = qs.filter(subject__slug=subject)
        if rtype:
            qs = qs.filter(resource_type=rtype)
        if q:
            qs = qs.filter(title__icontains=q)
        return qs

    def perform_create(self, serializer):
        serializer.save(uploaded_by=self.request.user)


class ResourceDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Resource.objects.select_related('uploaded_by', 'subject')
    serializer_class = ResourceSerializer

    def _check_owner(self):
        obj = self.get_object()
        if obj.uploaded_by != self.request.user:
            self.permission_denied(self.request, message='You can only modify your own resources.')

    def perform_update(self, serializer):
        self._check_owner()
        serializer.save()

    def perform_destroy(self, instance):
        if instance.uploaded_by != self.request.user:
            self.permission_denied(self.request, message='You can only delete your own resources.')
        instance.delete()
