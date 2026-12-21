"""Outbound sync to a dedicated Google calendar for the signed-in interviewer."""

from django.conf import settings
from django.http import HttpResponseRedirect
from django.views.decorators.cache import never_cache
from rest_framework.decorators import api_view
from rest_framework.response import Response

from hiring.constants import GOOGLE_CALLBACK_PATH, OAUTH_LIFETIME
from hiring.constants import OAUTH_COOKIE as COOKIE
from hiring.models import GoogleConnection, OAuthAttempt
from hiring.permissions import scope
from hiring.services.google_sync import finish_authorization, start_authorization, sync_member


@api_view(["GET", "POST", "DELETE"])
def connection(request):
    member = scope(request)
    rows = GoogleConnection.objects.filter(member=member)
    enabled = bool(settings.GOOGLE_CLIENT_ID and settings.GOOGLE_CLIENT_SECRET)
    if request.method == "DELETE":
        OAuthAttempt.objects.filter(member=member).delete()
        rows.delete()
        return Response({"connected": False, "configured": enabled})
    if request.method == "GET":
        link = rows.first()
        return Response(
            dict(
                connected=bool(link),
                configured=enabled,
                problem=link.problem if link else False,
                checked=link.checked if link else None,
            )
        )
    if not enabled:
        return Response({"detail": "Google OAuth credentials are not configured."}, 503)
    if rows.exists():
        sync_member(member.pk)
        return connection_status(member)
    url, verifier = start_authorization(member)
    result = Response({"url": url})
    result.set_cookie(
        COOKIE,
        verifier,
        max_age=int(OAUTH_LIFETIME.total_seconds()),
        httponly=True,
        secure=request.is_secure(),
        samesite="Lax",
        path=GOOGLE_CALLBACK_PATH,
    )
    result["Cache-Control"] = "no-store"
    return result


def connection_status(member):
    link = GoogleConnection.objects.get(member=member)
    return Response(
        dict(connected=True, configured=True, problem=link.problem, checked=link.checked)
    )


@never_cache
def callback(request):
    state = request.GET.get("state", "")
    verifier = request.COOKIES.get(COOKIE, "")
    ok = finish_authorization(state, verifier, request.GET.get("code"))
    result = HttpResponseRedirect("/?calendar=" + ("connected" if ok else "failed"))
    result.delete_cookie(COOKIE, path=GOOGLE_CALLBACK_PATH)
    result["Referrer-Policy"] = "no-referrer"
    return result
