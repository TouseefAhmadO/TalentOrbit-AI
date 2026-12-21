import secrets

from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.cache import never_cache
from rest_framework.decorators import api_view
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from hiring.models import CalendarLink, Interview, Notice
from hiring.permissions import scope, visible_candidates
from hiring.services.notifications import live
from hiring.utils.ical import calendar
from hiring.utils.tokens import digest


@never_cache
def feed(request, token):
    link = get_object_or_404(
        CalendarLink.objects.select_related("member"),
        digest=digest(token),
        member__user__is_active=True,
    )
    member = link.member
    rows = Interview.objects.filter(candidate__in=visible_candidates(member))
    content = calendar(rows.select_related("candidate").order_by("start"))
    response = HttpResponse(content, content_type="text/calendar; charset=utf-8")
    response["Referrer-Policy"] = "no-referrer"
    response["X-Robots-Tag"] = "noindex"
    return response


@api_view(["GET", "POST", "DELETE"])
def links(request):
    member = scope(request)
    if request.method == "POST":
        token = secrets.token_urlsafe(32)
        CalendarLink.objects.update_or_create(member=member, defaults={"digest": digest(token)})
        return Response({"path": f"/calendar/{token}.ics"})
    rows = CalendarLink.objects.filter(member=member)
    if request.method == "DELETE":
        rows.delete()
    return Response({"active": rows.exists()})


@api_view(["GET", "PATCH"])
def notices(request):
    member = scope(request)
    rows = Notice.objects.filter(meeting__candidate__in=visible_candidates(member)).order_by("-id")
    if request.method == "PATCH":
        pk = request.data.get("id")
        if pk == "all":
            member.notice_set.add(*rows.exclude(seen=member))
        elif type(pk) is int:
            get_object_or_404(rows, pk=pk).seen.add(member)
        else:
            raise ValidationError("Invalid notification.")
    unread = rows.exclude(seen=member)
    ids = set(unread.values_list("pk", flat=True))
    result = [
        dict(
            id=n.pk,
            subject=n.subject,
            body=n.body,
            recipient=n.recipient,
            state=n.state,
            created=n.created,
            unread=n.pk in ids,
        )
        for n in rows[:60]
    ]
    return Response(dict(items=result, unread=len(ids), live=live(member.org_id)))
