from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.db.models import Q, Count
from django.http import JsonResponse
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from .models import User, Resource, Comment, Subject
from .forms import RegisterForm, LoginForm, ResourceForm, CommentForm, ProfileForm
from .jwt_utils import tokens_for_user, set_auth_cookies, clear_auth_cookies


def register_view(request):
    if request.user.is_authenticated:
        return redirect('home')
    form = RegisterForm(request.POST or None)
    if form.is_valid():
        user = form.save()
        messages.success(request, f'Welcome, {user.first_name}! Your account has been created.')
        return _login_response(user, redirect('home'))
    return render(request, 'auth/register.html', {'form': form})


def login_view(request):
    if request.user.is_authenticated:
        return redirect('home')
    form = LoginForm(request, request.POST or None)
    if request.method == 'POST' and form.is_valid():
        user = form.get_user()
        return _login_response(user, redirect(request.GET.get('next', 'home')))
    return render(request, 'auth/login.html', {'form': form})


def logout_view(request):
    response = redirect('login')
    # Best-effort: blacklist the refresh token so it can't be reused.
    refresh = request.COOKIES.get('refresh_token')
    if refresh:
        try:
            RefreshToken(refresh).blacklist()
        except TokenError:
            pass
    clear_auth_cookies(response)
    return response


def _login_response(user, response):
    """Issue JWT cookies for `user` on the given (redirect) response."""
    access, refresh = tokens_for_user(user)
    set_auth_cookies(response, access, refresh)
    return response


@login_required
def home_view(request):
    query = request.GET.get('q', '')
    subject_filter = request.GET.get('subject', '')
    type_filter = request.GET.get('type', '')

    resources = Resource.objects.select_related('uploaded_by', 'subject').annotate(
        like_count=Count('likes')
    )

    if query:
        resources = resources.filter(
            Q(title__icontains=query) |
            Q(description__icontains=query) |
            Q(uploaded_by__username__icontains=query)
        )
    if subject_filter:
        resources = resources.filter(subject__slug=subject_filter)
    if type_filter:
        resources = resources.filter(resource_type=type_filter)

    subjects = Subject.objects.all()
    featured = Resource.objects.filter(is_featured=True)[:3]
    recent = Resource.objects.order_by('-created_at')[:5]
    popular = Resource.objects.annotate(like_count=Count('likes')).order_by('-like_count')[:5]

    context = {
        'resources': resources,
        'subjects': subjects,
        'featured': featured,
        'recent': recent,
        'popular': popular,
        'query': query,
        'subject_filter': subject_filter,
        'type_filter': type_filter,
        'resource_types': Resource.TYPE_CHOICES,
    }
    return render(request, 'resources/home.html', context)


@login_required
def resource_detail(request, pk):
    resource = get_object_or_404(Resource, pk=pk)
    comment_form = CommentForm()

    if request.method == 'POST':
        comment_form = CommentForm(request.POST)
        if comment_form.is_valid():
            comment = comment_form.save(commit=False)
            comment.resource = resource
            comment.author = request.user
            comment.save()
            messages.success(request, 'Comment added!')
            return redirect('resource_detail', pk=pk)

    related = Resource.objects.filter(subject=resource.subject).exclude(pk=pk)[:4]
    context = {
        'resource': resource,
        'comment_form': comment_form,
        'comments': resource.comments.select_related('author'),
        'related': related,
        'user_liked': request.user in resource.likes.all(),
    }
    return render(request, 'resources/detail.html', context)


@login_required
def resource_create(request):
    form = ResourceForm(request.POST or None, request.FILES or None)
    if form.is_valid():
        resource = form.save(commit=False)
        resource.uploaded_by = request.user
        resource.save()
        messages.success(request, '🎉 Resource published successfully!')
        return redirect('resource_detail', pk=resource.pk)
    return render(request, 'resources/form.html', {'form': form, 'action': 'Add New'})


@login_required
def resource_edit(request, pk):
    resource = get_object_or_404(Resource, pk=pk)
    if resource.uploaded_by != request.user:
        messages.error(request, 'You can only edit your own resources.')
        return redirect('resource_detail', pk=pk)
    form = ResourceForm(request.POST or None, request.FILES or None, instance=resource)
    if form.is_valid():
        form.save()
        messages.success(request, 'Resource updated!')
        return redirect('resource_detail', pk=pk)
    return render(request, 'resources/form.html', {'form': form, 'action': 'Edit', 'resource': resource})


@login_required
def resource_delete(request, pk):
    resource = get_object_or_404(Resource, pk=pk)
    if resource.uploaded_by != request.user:
        messages.error(request, 'You can only delete your own resources.')
        return redirect('resource_detail', pk=pk)
    if request.method == 'POST':
        resource.delete()
        messages.success(request, 'Resource deleted.')
        return redirect('home')
    return render(request, 'resources/confirm_delete.html', {'resource': resource})


@login_required
def toggle_like(request, pk):
    resource = get_object_or_404(Resource, pk=pk)
    if request.user in resource.likes.all():
        resource.likes.remove(request.user)
        liked = False
    else:
        resource.likes.add(request.user)
        liked = True
    return JsonResponse({'liked': liked, 'count': resource.likes_count()})


@login_required
def profile_view(request, username=None):
    if username:
        profile_user = get_object_or_404(User, username=username)
    else:
        profile_user = request.user

    user_resources = Resource.objects.filter(uploaded_by=profile_user).annotate(
        like_count=Count('likes')
    )
    context = {
        'profile_user': profile_user,
        'user_resources': user_resources,
        'is_own_profile': profile_user == request.user,
    }
    return render(request, 'resources/profile.html', context)


@login_required
def profile_edit(request):
    form = ProfileForm(request.POST or None, request.FILES or None, instance=request.user)
    if form.is_valid():
        form.save()
        messages.success(request, 'Profile updated!')
        return redirect('profile')
    return render(request, 'resources/profile_edit.html', {'form': form})


@login_required
def delete_comment(request, pk):
    comment = get_object_or_404(Comment, pk=pk)
    if comment.author == request.user:
        resource_pk = comment.resource.pk
        comment.delete()
        messages.success(request, 'Comment deleted.')
        return redirect('resource_detail', pk=resource_pk)
    messages.error(request, 'Permission denied.')
    return redirect('home')
