"""Outbound sync to a dedicated Google calendar for the signed-in interviewer."""

import base64
import hashlib
import secrets
from urllib.parse import quote, urlencode

import requests
from cryptography.fernet import Fernet, InvalidToken
from django.conf import settings
from django.db import transaction
from django.utils import timezone

from hiring.constants import (
    GOOGLE_CALENDAR_SCOPE,
    GOOGLE_CALENDAR_URL,
    GOOGLE_CALLBACK_PATH,
    GOOGLE_TOKEN_URL,
    OAUTH_LIFETIME,
)
from hiring.models import GoogleConnection, Interview, OAuthAttempt
from hiring.utils.tokens import digest

ERRORS = (requests.RequestException, InvalidToken, KeyError, ValueError, TypeError)


def cipher():
    key = hashlib.sha256(("hireflow-google-v1:" + settings.SECRET_KEY).encode()).digest()
    return Fernet(base64.urlsafe_b64encode(key))


def exchange(**params):
    r = requests.post(
        GOOGLE_TOKEN_URL,
        data=dict(
            client_id=settings.GOOGLE_CLIENT_ID,
            client_secret=settings.GOOGLE_CLIENT_SECRET,
            **params,
        ),
        timeout=6,
    )
    r.raise_for_status()
    return r.json()


def google(method, url, access, payload=None, allow=()):
    r = requests.request(
        method, url, headers={"Authorization": "Bearer " + access}, json=payload, timeout=6
    )
    if r.status_code not in allow:
        r.raise_for_status()
    return r


def start_authorization(member):
    state = secrets.token_urlsafe(32)
    verifier = secrets.token_urlsafe(48)
    challenge = (
        base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
    )
    OAuthAttempt.objects.filter(member=member).delete()
    OAuthAttempt.objects.create(member=member, digest=digest(state + verifier))
    query = urlencode(
        dict(
            client_id=settings.GOOGLE_CLIENT_ID,
            response_type="code",
            scope=GOOGLE_CALENDAR_SCOPE,
            state=state,
            access_type="offline",
            prompt="consent",
            code_challenge=challenge,
            code_challenge_method="S256",
            redirect_uri=settings.ORIGIN + GOOGLE_CALLBACK_PATH,
        )
    )
    return "https://accounts.google.com/o/oauth2/v2/auth?" + query, verifier


def finish_authorization(state, verifier, code):
    ok = False
    if state and verifier:
        with transaction.atomic():
            attempt = (
                OAuthAttempt.objects.select_for_update()
                .filter(
                    digest=digest(state + verifier),
                    created__gte=timezone.now() - OAUTH_LIFETIME,
                )
                .first()
            )
            if attempt:
                member = attempt.member
                attempt.delete()
        if attempt and code and member.user.is_active:
            try:
                tokens = exchange(
                    code=code,
                    code_verifier=verifier,
                    grant_type="authorization_code",
                    redirect_uri=settings.ORIGIN + GOOGLE_CALLBACK_PATH,
                )
                encrypted = cipher().encrypt(tokens["refresh_token"].encode()).decode()
                calendar = google(
                    "POST",
                    GOOGLE_CALENDAR_URL,
                    tokens["access_token"],
                    {"summary": "TalentOrbit AI · " + member.org.name, "timeZone": "UTC"},
                ).json()
                GoogleConnection.objects.create(
                    member=member, calendar_id=calendar["id"], encrypted_token=encrypted
                )
                sync_member(member.pk)
                ok = True
            except ERRORS:
                pass
    return ok


@transaction.atomic
def sync_member(pk):
    link = GoogleConnection.objects.select_for_update().filter(member_id=pk).first()
    if not link:
        return
    member = link.member
    rows = Interview.objects.filter(
        host_id=member.user_id, candidate__job__org_id=member.org_id, end__gte=timezone.now()
    ).select_related("candidate")
    if not member.admin:
        rows = rows.filter(candidate__owner_id=member.user_id)
    url = GOOGLE_CALENDAR_URL + "/" + quote(link.calendar_id, safe="") + "/events"
    access = None
    try:
        changed = 0
        for item in rows.order_by("start"):
            key = str(item.pk)
            if link.synced.get(key) == item.revision:
                continue
            cancelled = item.status == "Cancelled"
            if cancelled and key not in link.synced:
                continue
            if not access:
                token = cipher().decrypt(link.encrypted_token.encode()).decode()
                access = exchange(grant_type="refresh_token", refresh_token=token)["access_token"]
            eid = "af" + hashlib.sha256((link.calendar_id + ":" + key).encode()).hexdigest()[:32]
            endpoint = url + "/" + eid
            if cancelled:
                google("DELETE", endpoint, access, allow=(404, 410))
            else:
                payload = dict(
                    summary=item.title + " · " + item.candidate.name,
                    location=item.location,
                    start={"dateTime": item.start.isoformat()},
                    end={"dateTime": item.end.isoformat()},
                )
                if key in link.synced:
                    google("PUT", endpoint, access, payload)
                else:
                    result = google("POST", url, access, dict(id=eid, **payload), allow=(409,))
                    if result.status_code == 409:
                        google("PUT", endpoint, access, payload)
            link.synced[key] = item.revision
            changed += 1
            if changed >= 5:
                break
        link.problem = False
    except ERRORS:
        link.problem = True
    link.checked = timezone.now()
    link.save(update_fields=["problem", "checked", "synced"])
