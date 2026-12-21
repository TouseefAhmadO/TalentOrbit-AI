import secrets

from django.conf import settings
from django.contrib.auth.models import User
from django.db import IntegrityError, transaction
from rest_framework.exceptions import PermissionDenied, ValidationError


def register_user(fields, payload):
    email = fields["email"]
    password = fields["password"]
    code = payload.get("registration_code", "")
    if settings.CLOUD and (
        not isinstance(code, str)
        or len(settings.REGISTRATION_CODE) < 20
        or not secrets.compare_digest(code.encode(), settings.REGISTRATION_CODE.encode())
    ):
        raise PermissionDenied("A valid registration code is required.")
    if settings.CLOUD and email not in settings.REGISTRATION_EMAILS:
        raise PermissionDenied("Registration is limited to approved email addresses.")
    if set(payload) - {"email", "password", "name", "registration_code"}:
        raise ValidationError({"detail": "Unexpected registration fields."})
    try:
        with transaction.atomic():
            user = User.objects.create_user(
                username=email, email=email, first_name=fields["name"], password=password
            )
    except IntegrityError:
        raise ValidationError({"detail": "Email already registered."})
    return user
