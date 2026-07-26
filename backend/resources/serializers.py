from django.contrib.auth.password_validation import validate_password
from django.utils.text import slugify
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import User, Resource, Subject, Comment


class UserSerializer(serializers.ModelSerializer):
    resources_count = serializers.SerializerMethodField()
    likes_given_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'username', 'first_name', 'last_name', 'email',
            'role', 'bio', 'avatar', 'resources_count', 'likes_given_count',
        ]
        read_only_fields = ['id', 'resources_count', 'likes_given_count']

    def get_resources_count(self, obj):
        return obj.resources.count()

    def get_likes_given_count(self, obj):
        return obj.liked_resources.count()


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])
    password2 = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ['username', 'first_name', 'last_name', 'email', 'role', 'password', 'password2']

    def validate(self, attrs):
        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({'password2': "Passwords don't match."})
        return attrs

    def create(self, validated_data):
        validated_data.pop('password2')
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user


class MyTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Adds basic user info to the login token claims and response body."""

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


class SubjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = Subject
        fields = ['id', 'name', 'slug', 'icon', 'color']


class CommentSerializer(serializers.ModelSerializer):
    author = UserSerializer(read_only=True)

    class Meta:
        model = Comment
        fields = ['id', 'resource', 'author', 'content', 'created_at']
        read_only_fields = ['id', 'author', 'created_at', 'resource']


class ResourceSerializer(serializers.ModelSerializer):
    uploaded_by = UserSerializer(read_only=True)
    verified_by = UserSerializer(read_only=True)
    subject = SubjectSerializer(read_only=True)
    subject_name = serializers.CharField(write_only=True, required=False, allow_blank=True)
    subject_slug = serializers.CharField(write_only=True, required=False, allow_blank=True)

    like_count = serializers.IntegerField(source='likes_count', read_only=True)
    comments_count = serializers.SerializerMethodField()
    youtube_embed_url = serializers.SerializerMethodField()
    youtube_thumbnail = serializers.SerializerMethodField()
    type_icon = serializers.SerializerMethodField()
    user_liked = serializers.SerializerMethodField()

    class Meta:
        model = Resource
        fields = [
            'id', 'title', 'description', 'resource_type',
            'subject', 'subject_name', 'subject_slug',
            'uploaded_by', 'is_teacher_verified', 'verified_by',
            'created_at', 'updated_at', 'is_featured',
            'note_content', 'youtube_url', 'external_url',
            'file_upload', 'thumbnail',
            'like_count', 'comments_count',
            'youtube_embed_url', 'youtube_thumbnail', 'type_icon',
            'user_liked',
        ]
        read_only_fields = [
            'id', 'uploaded_by', 'is_teacher_verified', 'verified_by',
            'created_at', 'updated_at', 'is_featured', 'like_count', 'comments_count',
            'youtube_embed_url', 'youtube_thumbnail', 'type_icon',
            'user_liked',
        ]

    def create(self, validated_data):
        subj_name = validated_data.pop('subject_name', None) or validated_data.pop('subject_slug', None)
        if subj_name and str(subj_name).strip():
            name = str(subj_name).strip()
            slug = slugify(name) or name.lower().replace(' ', '-')
            subject, _ = Subject.objects.get_or_create(
                slug=slug,
                defaults={'name': name, 'icon': '📚'}
            )
            validated_data['subject'] = subject
        return super().create(validated_data)

    def update(self, instance, validated_data):
        if 'subject_name' in validated_data or 'subject_slug' in validated_data:
            subj_name = validated_data.pop('subject_name', None) or validated_data.pop('subject_slug', None)
            if subj_name and str(subj_name).strip():
                name = str(subj_name).strip()
                slug = slugify(name) or name.lower().replace(' ', '-')
                subject, _ = Subject.objects.get_or_create(
                    slug=slug,
                    defaults={'name': name, 'icon': '📚'}
                )
                instance.subject = subject
            else:
                instance.subject = None
        return super().update(instance, validated_data)

    def get_comments_count(self, obj):
        return obj.comments.count()

    def get_youtube_embed_url(self, obj):
        if obj.resource_type == 'youtube':
            return obj.get_youtube_embed_url()
        return None

    def get_youtube_thumbnail(self, obj):
        if obj.resource_type == 'youtube':
            return obj.get_youtube_thumbnail()
        return None

    def get_type_icon(self, obj):
        return obj.type_icon()

    def get_user_liked(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return request.user in obj.likes.all()
        return False
