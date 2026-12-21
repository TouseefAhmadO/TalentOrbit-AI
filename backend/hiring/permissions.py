import secrets

from django.conf import settings
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import BasePermission

from .models import Candidate, Membership


def scope(request, admin=False) -> Membership:
    key = request.headers.get("X-Organization", "")
    if not key.isdecimal() or len(key) > 18:
        raise PermissionDenied("Select an organization.")
    member = Membership.objects.filter(user=request.user, org_id=int(key)).first()
    if not member or (admin and not member.admin):
        raise PermissionDenied("Organization access denied.")
    return member


def visible_candidates(member: Membership):
    rows = Candidate.objects.filter(job__org_id=member.org_id)
    return rows if member.admin else rows.filter(owner_id=member.user_id)


class IsScheduler(BasePermission):
    def has_permission(self, request, view):
        secret = settings.CRON_SECRET
        return len(secret) >= 32 and secrets.compare_digest(
            request.headers.get("Authorization", "").encode(), ("Bearer " + secret).encode()
        )
