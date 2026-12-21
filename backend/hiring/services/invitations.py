import secrets

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from hiring.constants import INVITE_LIFETIME
from hiring.models import Invitation, Membership
from hiring.utils.tokens import digest


def issue_invite(member, email):
    rows = Invitation.objects.filter(org_id=member.org_id)
    if Membership.objects.filter(org_id=member.org_id, user__username=email).exists():
        raise ValidationError("Already a member.")
    token = secrets.token_urlsafe(32)
    rows.update_or_create(
        org_id=member.org_id,
        email=email,
        defaults=dict(digest=digest(token), expires=timezone.now() + INVITE_LIFETIME),
    )
    return token


@transaction.atomic
def accept_invite(user, token):
    invite = (
        Invitation.objects.select_for_update()
        .filter(digest=digest(token), email=user.username, expires__gt=timezone.now())
        .first()
    )
    if not invite:
        raise ValidationError("Invalid or expired link. Sign in with the invited email.")
    member, _ = Membership.objects.get_or_create(user=user, org=invite.org)
    invite.delete()
    return member
