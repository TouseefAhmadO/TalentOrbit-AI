from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers


class Credentials(serializers.Serializer):
    email = serializers.EmailField(max_length=150)
    password = serializers.CharField(trim_whitespace=False, max_length=256)

    def validate_email(self, email):
        return email.lower()


class Registration(Credentials):
    name = serializers.CharField(max_length=100)

    def validate(self, data):
        user = User(username=data["email"], email=data["email"], first_name=data["name"])
        validate_password(data["password"], user)
        return data
