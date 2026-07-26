from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    ROLE_CHOICES = [('student', 'Student'), ('teacher', 'Teacher')]
    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default='student')
    bio = models.TextField(blank=True)
    avatar = models.ImageField(upload_to='avatars/', blank=True, null=True)

    def is_teacher(self):
        return self.role == 'teacher'

    def __str__(self):
        return f"{self.get_full_name() or self.username} ({self.role})"


class Subject(models.Model):
    name = models.CharField(max_length=100)
    slug = models.SlugField(unique=True)
    icon = models.CharField(max_length=50, default='📚')
    color = models.CharField(max_length=20, default='#6C63FF')

    def __str__(self):
        return self.name

    class Meta:
        ordering = ['name']


class Resource(models.Model):
    TYPE_CHOICES = [
        ('note', 'Note / Document'),
        ('youtube', 'YouTube Video'),
        ('file', 'File Upload'),
        ('link', 'External Link'),
        ('assignment', 'Assignment / Task'),
    ]

    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    resource_type = models.CharField(max_length=10, choices=TYPE_CHOICES)
    subject = models.ForeignKey(Subject, on_delete=models.SET_NULL, null=True, blank=True, related_name='resources')
    uploaded_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='resources')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_featured = models.BooleanField(default=False)

    # Teacher verification of student submissions/resources
    is_teacher_verified = models.BooleanField(default=False)
    verified_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='verified_resources')

    # Type-specific fields
    note_content = models.TextField(blank=True)           # For notes & assignment details
    youtube_url = models.URLField(blank=True)              # For YouTube
    external_url = models.URLField(blank=True)            # For external links
    file_upload = models.FileField(upload_to='resources/', blank=True, null=True)  # For files & assignment files
    thumbnail = models.ImageField(upload_to='thumbnails/', blank=True, null=True)

    likes = models.ManyToManyField(User, related_name='liked_resources', blank=True)

    def _extract_youtube_id(self):
        """Extract the 11-character video ID from any known YouTube URL format."""
        import re
        if not self.youtube_url:
            return None
        pattern = r'(?:youtube\.com/(?:watch\?(?:.*&)?v=|embed/|shorts/|v/)|youtu\.be/)([a-zA-Z0-9_-]{11})'
        match = re.search(pattern, self.youtube_url)
        return match.group(1) if match else None

    def get_youtube_embed_url(self):
        video_id = self._extract_youtube_id()
        if video_id:
            return f"https://www.youtube.com/embed/{video_id}"
        return self.youtube_url

    def get_youtube_watch_url(self):
        video_id = self._extract_youtube_id()
        if video_id:
            return f"https://www.youtube.com/watch?v={video_id}"
        return self.youtube_url

    def get_youtube_thumbnail(self):
        video_id = self._extract_youtube_id()
        if video_id:
            return f"https://img.youtube.com/vi/{video_id}/mqdefault.jpg"
        return ''

    def likes_count(self):
        return self.likes.count()

    def type_icon(self):
        icons = {
            'note': '📝',
            'youtube': '▶️',
            'file': '📎',
            'link': '🔗',
            'assignment': '📑',
        }
        return icons.get(self.resource_type, '📄')

    def __str__(self):
        return self.title

    class Meta:
        ordering = ['-created_at']


class Comment(models.Model):
    resource = models.ForeignKey(Resource, on_delete=models.CASCADE, related_name='comments')
    author = models.ForeignKey(User, on_delete=models.CASCADE)
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Comment by {self.author} on {self.resource}"

    class Meta:
        ordering = ['created_at']
