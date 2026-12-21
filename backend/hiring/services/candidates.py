from django.db import IntegrityError, transaction
from rest_framework.exceptions import ValidationError

from hiring.models import Candidate, Job
from hiring.serializers.recruiting import JobData, Profile


def save_profile(member, payload, instance=None):
    data = Profile(instance, data=payload, partial=instance is not None)
    data.fields["job"].queryset = Job.objects.filter(org_id=member.org_id)
    data.is_valid(raise_exception=True)
    owner = instance.owner if instance else member.user
    values = data.validated_data
    duplicates = Candidate.objects.filter(
        owner=owner,
        email=values.get("email", getattr(instance, "email", None)),
        job=values.get("job", getattr(instance, "job", None)),
    )
    if instance:
        duplicates = duplicates.exclude(pk=instance.pk)
    if duplicates.exists():
        raise ValidationError({"email": "Already applied to this job."})
    try:
        with transaction.atomic():
            data.save(owner=owner)
    except IntegrityError:
        raise ValidationError({"email": "Already applied to this job."})
    return data.instance


def create_job(member, payload):
    data = JobData(data=payload)
    data.is_valid(raise_exception=True)
    try:
        with transaction.atomic():
            return data.save(org=member.org)
    except IntegrityError as exc:
        raise ValidationError({"title": "This job already exists."}) from exc
