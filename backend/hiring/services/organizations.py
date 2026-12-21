from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import PermissionDenied, ValidationError

from hiring.models import Membership, Organization


@transaction.atomic
def create_workspace(user, name: str) -> Membership:
    organization = Organization.objects.create(name=name)
    return Membership.objects.create(org=organization, user=user, admin=True)


@transaction.atomic
def change_member(actor: Membership, user_id: int, *, role: str | None) -> None:
    """A missing role removes the membership. Recheck authority after taking the lock."""
    Organization.objects.select_for_update().get(pk=actor.org_id)
    members = Membership.objects.filter(org_id=actor.org_id)
    if not members.filter(pk=actor.pk, admin=True).exists():
        raise PermissionDenied("Organization access denied.")
    if type(user_id) is not int or user_id == actor.user_id:
        raise ValidationError("Choose another member.")
    target = get_object_or_404(members, user_id=user_id)
    if role is None:
        target.delete()
        return
    target.admin = role == "Admin"
    target.save(update_fields=["admin"])
