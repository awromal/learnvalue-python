"""JWT-authenticated REST API endpoints (Authorization: Bearer <token>)."""
from django.db.models import Q, Count
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import Resource, Subject, Comment, User
from .serializers import (
    MyTokenObtainPairSerializer,
    RegisterSerializer,
    ResourceSerializer,
    UserSerializer,
    SubjectSerializer,
    CommentSerializer,
)


# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------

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
    """POST {refresh} -> blacklist the refresh token."""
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


# ---------------------------------------------------------------------------
# User / Profile
# ---------------------------------------------------------------------------

class MeView(generics.RetrieveUpdateAPIView):
    """GET/PATCH the authenticated user's own profile."""
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user


class PublicProfileView(generics.RetrieveAPIView):
    """GET a user's public profile by username."""
    serializer_class = UserSerializer
    lookup_field = 'username'
    queryset = User.objects.all()


# ---------------------------------------------------------------------------
# Subjects
# ---------------------------------------------------------------------------

class SubjectListView(generics.ListAPIView):
    """GET all subjects."""
    serializer_class = SubjectSerializer
    queryset = Subject.objects.all()
    permission_classes = [permissions.IsAuthenticated]


# ---------------------------------------------------------------------------
# Resources
# ---------------------------------------------------------------------------

class ResourceListCreateView(generics.ListCreateAPIView):
    serializer_class = ResourceSerializer

    def get_queryset(self):
        qs = Resource.objects.select_related('uploaded_by', 'subject', 'verified_by')
        subject = self.request.query_params.get('subject')
        rtype = self.request.query_params.get('type')
        q = self.request.query_params.get('q')
        user = self.request.query_params.get('user')

        # Privacy rule: If user is a student, hide student-submitted assignments of OTHER students
        if self.request.user.is_authenticated and self.request.user.role == 'student':
            qs = qs.filter(
                ~Q(resource_type='assignment', uploaded_by__role='student') |
                Q(resource_type='assignment', uploaded_by=self.request.user)
            )

        if subject:
            qs = qs.filter(subject__slug=subject)
        if rtype:
            qs = qs.filter(resource_type=rtype)
        if q:
            qs = qs.filter(
                Q(title__icontains=q) |
                Q(description__icontains=q) |
                Q(subject__name__icontains=q) |
                Q(uploaded_by__username__icontains=q)
            )
        if user:
            qs = qs.filter(uploaded_by__username=user)
        return qs

    def perform_create(self, serializer):
        serializer.save(uploaded_by=self.request.user)


class ResourceDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Resource.objects.select_related('uploaded_by', 'subject', 'verified_by')
    serializer_class = ResourceSerializer

    def get_object(self):
        obj = super().get_object()
        # Privacy check: Student-submitted assignments are strictly private to uploader student and teachers
        if obj.resource_type == 'assignment' and obj.uploaded_by.role == 'student':
            if self.request.user.is_authenticated and self.request.user.role != 'teacher' and self.request.user != obj.uploaded_by:
                self.permission_denied(
                    self.request,
                    message='Student assignment submissions are private to the uploader and teachers.'
                )
        return obj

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


# ---------------------------------------------------------------------------
# Likes & Verification
# ---------------------------------------------------------------------------

class ToggleLikeView(APIView):
    """POST to toggle like on a resource."""
    def post(self, request, pk):
        resource = get_object_or_404(Resource, pk=pk)
        if request.user in resource.likes.all():
            resource.likes.remove(request.user)
            liked = False
        else:
            resource.likes.add(request.user)
            liked = True
        return Response({'liked': liked, 'count': resource.likes_count()})


class ToggleVerifyView(APIView):
    """POST to toggle teacher verification on a student resource (Teachers only)."""
    def post(self, request, pk):
        if request.user.role != 'teacher':
            return Response({'detail': 'Only teachers can verify resources.'}, status=status.HTTP_403_FORBIDDEN)
        resource = get_object_or_404(Resource, pk=pk)
        if resource.is_teacher_verified:
            resource.is_teacher_verified = False
            resource.verified_by = None
        else:
            resource.is_teacher_verified = True
            resource.verified_by = request.user
        resource.save()
        return Response({
            'is_teacher_verified': resource.is_teacher_verified,
            'verified_by': UserSerializer(resource.verified_by).data if resource.verified_by else None
        })


# ---------------------------------------------------------------------------
# Comments
# ---------------------------------------------------------------------------

class CommentListCreateView(generics.ListCreateAPIView):
    """GET comments for a resource, POST to add one."""
    serializer_class = CommentSerializer

    def get_queryset(self):
        return Comment.objects.filter(
            resource_id=self.kwargs['resource_pk']
        ).select_related('author')

    def perform_create(self, serializer):
        resource = get_object_or_404(Resource, pk=self.kwargs['resource_pk'])
        serializer.save(author=self.request.user, resource=resource)


class CommentDeleteView(generics.DestroyAPIView):
    """DELETE a comment (author only)."""
    serializer_class = CommentSerializer
    queryset = Comment.objects.all()

    def perform_destroy(self, instance):
        if instance.author != self.request.user:
            self.permission_denied(self.request, message='You can only delete your own comments.')
        instance.delete()
