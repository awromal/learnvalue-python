from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User, Resource, Subject, Comment


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    list_display = ['username', 'email', 'first_name', 'last_name', 'role', 'is_active']
    list_filter = ['role', 'is_active']
    fieldsets = UserAdmin.fieldsets + (
        ('Role & Bio', {'fields': ('role', 'bio', 'avatar')}),
    )


@admin.register(Subject)
class SubjectAdmin(admin.ModelAdmin):
    list_display = ['name', 'slug', 'icon', 'color']
    prepopulated_fields = {'slug': ('name',)}


@admin.register(Resource)
class ResourceAdmin(admin.ModelAdmin):
    list_display = ['title', 'resource_type', 'subject', 'uploaded_by', 'created_at', 'is_featured']
    list_filter = ['resource_type', 'subject', 'is_featured']
    search_fields = ['title', 'description']
    list_editable = ['is_featured']


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ['author', 'resource', 'created_at']
