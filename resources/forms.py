from django import forms
from django.contrib.auth.forms import UserCreationForm, AuthenticationForm
from .models import User, Resource, Comment, Subject


class RegisterForm(UserCreationForm):
    first_name = forms.CharField(max_length=50, required=True)
    last_name = forms.CharField(max_length=50, required=True)
    email = forms.EmailField(required=True)
    role = forms.ChoiceField(choices=User.ROLE_CHOICES)

    class Meta:
        model = User
        fields = ['username', 'first_name', 'last_name', 'email', 'role', 'password1', 'password2']

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        for field in self.fields.values():
            field.widget.attrs['class'] = 'form-input'


class LoginForm(AuthenticationForm):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        for field in self.fields.values():
            field.widget.attrs['class'] = 'form-input'


class ResourceForm(forms.ModelForm):
    class Meta:
        model = Resource
        fields = ['title', 'description', 'resource_type', 'subject',
                  'note_content', 'youtube_url', 'external_url', 'file_upload', 'thumbnail']
        widgets = {
            'title': forms.TextInput(attrs={'class': 'form-input', 'placeholder': 'Resource title'}),
            'description': forms.Textarea(attrs={'class': 'form-input', 'rows': 3, 'placeholder': 'Brief description'}),
            'resource_type': forms.Select(attrs={'class': 'form-input', 'id': 'id_resource_type'}),
            'subject': forms.Select(attrs={'class': 'form-input'}),
            'note_content': forms.Textarea(attrs={'class': 'form-input', 'rows': 10, 'placeholder': 'Write your notes here...'}),
            'youtube_url': forms.URLInput(attrs={'class': 'form-input', 'placeholder': 'https://youtube.com/watch?v=...'}),
            'external_url': forms.URLInput(attrs={'class': 'form-input', 'placeholder': 'https://example.com'}),
            'file_upload': forms.FileInput(attrs={'class': 'form-input'}),
            'thumbnail': forms.FileInput(attrs={'class': 'form-input'}),
        }


class CommentForm(forms.ModelForm):
    class Meta:
        model = Comment
        fields = ['content']
        widgets = {
            'content': forms.Textarea(attrs={'class': 'form-input', 'rows': 3, 'placeholder': 'Add a comment...'})
        }


class ProfileForm(forms.ModelForm):
    class Meta:
        model = User
        fields = ['first_name', 'last_name', 'email', 'bio', 'avatar']
        widgets = {
            'first_name': forms.TextInput(attrs={'class': 'form-input'}),
            'last_name': forms.TextInput(attrs={'class': 'form-input'}),
            'email': forms.EmailInput(attrs={'class': 'form-input'}),
            'bio': forms.Textarea(attrs={'class': 'form-input', 'rows': 4}),
            'avatar': forms.FileInput(attrs={'class': 'form-input'}),
        }
