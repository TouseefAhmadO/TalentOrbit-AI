from datetime import timedelta

from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers
from rest_framework.exceptions import ValidationError

from hiring.models import Interview, Organization
from hiring.permissions import visible_candidates
from hiring.serializers.recruiting import Booking

from .dispatch import after_booking
from .notifications import notify


@transaction.atomic
def save_interview(membership, payload, *, updating):
    # Serialize conflict checks and writes in this workspace.
    Organization.objects.select_for_update().get(pk=membership.org_id)
    people = visible_candidates(membership)
    rows = Interview.objects.filter(candidate__in=people).select_related("host")
    now = timezone.now()
    instance = None
    if updating:
        pk = serializers.IntegerField().run_validation(payload.get("id"))
        instance = get_object_or_404(rows, pk=pk)
        if instance.status != "Scheduled":
            raise ValidationError("Only scheduled interviews can be changed.")
        status = payload.get("status")
        if status is not None:
            return transition_interview(instance, status, now)
    form = Booking(instance, data=payload, partial=bool(instance))
    form.fields["candidate"].queryset = people
    form.is_valid(raise_exception=True)
    fields = form.validated_data
    start = fields.get("start", getattr(instance, "start", None))
    minutes = fields.get("minutes", getattr(instance, "minutes", None))
    candidate = fields.get("candidate", getattr(instance, "candidate", None))
    host = instance.host if instance else membership.user
    if instance and candidate != instance.candidate:
        raise ValidationError("Reschedule the same candidate or create a new interview.")
    if start <= now:
        raise ValidationError("Choose a future start time.")
    end = start + timedelta(minutes=minutes)
    overlaps = Interview.objects.filter(
        candidate__job__org_id=membership.org_id, status="Scheduled", start__lt=end, end__gt=start
    ).filter(Q(host=host) | Q(candidate__email=candidate.email))
    if instance:
        overlaps = overlaps.exclude(pk=instance.pk)
    if overlaps.exists():
        raise ValidationError("The interviewer or candidate already has a booking at that time.")
    saved = form.save(host=host, end=end, revision=instance.revision + 1 if instance else 0)
    notify(saved, "Rescheduled" if instance else "Scheduled")
    after_booking(saved)
    return saved


def transition_interview(instance: Interview, status: str, now) -> Interview:
    if status not in ("Cancelled", "Completed") or (status == "Completed" and instance.start > now):
        raise ValidationError("Only started interviews can be completed. Check the status.")
    instance.status = status
    instance.revision += 1
    instance.save(update_fields=["status", "revision", "updated"])
    notify(instance, status)
    after_booking(instance)
    return instance
