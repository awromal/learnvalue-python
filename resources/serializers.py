from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import User, Resource, Subject, Comment


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'first_name', 'last_name', 'email', 'role', 'bio', 'avatar']
        read_only_fields = ['id']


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
    author = serializers.StringRelatedField(read_only=True)

    class Meta:
        model = Comment
        fields = ['id', 'resource', 'author', 'content', 'created_at']
        read_only_fields = ['id', 'author', 'created_at']


class ResourceSerializer(serializers.ModelSerializer):
    uploaded_by = serializers.StringRelatedField(read_only=True)
    subject = serializers.SlugRelatedField(
        slug_field='slug', queryset=Subject.objects.all(), required=False, allow_null=True
    )
    like_count = serializers.IntegerField(source='likes_count', read_only=True)

    class Meta:
        model = Resource
        fields = [
            'id', 'title', 'description', 'resource_type', 'subject', 'uploaded_by',
            'created_at', 'updated_at', 'is_featured', 'note_content', 'youtube_url',
            'external_url', 'file_upload', 'thumbnail', 'like_count',
        ]
        read_only_fields = ['id', 'uploaded_by', 'created_at', 'updated_at', 'is_featured', 'like_count']
