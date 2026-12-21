from datetime import timedelta

from django.db.models import Count
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers

from hiring.models import Interview, Job
from hiring.permissions import visible_candidates


def hiring_stats(member, job_id=None):
    people = visible_candidates(member)
    jobs = Job.objects.filter(org_id=member.org_id)
    if job_id:
        pk = serializers.IntegerField().run_validation(job_id)
        job = get_object_or_404(jobs, pk=pk)
        people = people.filter(job=job)
        jobs = jobs.filter(pk=pk)
    counts = {r["stage"]: r["n"] for r in people.values("stage").annotate(n=Count("id"))}
    events = Interview.objects.filter(candidate__in=people)
    totals = {r["job"]: r["n"] for r in people.values("job").annotate(n=Count("id"))}
    return dict(
        total=sum(counts.values()),
        stages=counts,
        positions=[dict(name=j.title, count=totals.get(j.pk, 0)) for j in jobs.order_by("title")],
        upcoming=events.filter(status="Scheduled", start__gt=timezone.now()).count(),
        completed=events.filter(status="Completed").count(),
        recent=list(
            people.filter(applied__gte=timezone.now().date() - timedelta(days=13))
            .values("applied")
            .annotate(count=Count("id"))
            .order_by("applied")
        ),
        today=timezone.now().date(),
    )
