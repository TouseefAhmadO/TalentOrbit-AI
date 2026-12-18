"""Outbound sync to a dedicated Google calendar for the signed-in interviewer."""
from datetime import timedelta
from urllib.parse import urlencode,quote
import base64
import hashlib
import secrets
import requests
from cryptography.fernet import Fernet, InvalidToken
from django.conf import settings
from django.db import transaction
from django.http import HttpResponseRedirect
from django.utils import timezone
from django.views.decorators.cache import never_cache
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Interview,GoogleConnection,OAuthAttempt
from .organizations import scope,digest

SCOPE='https://www.googleapis.com/auth/calendar.app.created'
BASE='https://www.googleapis.com/calendar/v3/calendars'
TOKEN='https://oauth2.googleapis.com/token'
COOKIE='hf_google_state'
CALLBACK='/api/google/callback/'
ERRORS=(requests.RequestException,InvalidToken,KeyError,ValueError,TypeError)


def cipher():
    key=hashlib.sha256(('hireflow-google-v1:'+settings.SECRET_KEY).encode()).digest()
    return Fernet(base64.urlsafe_b64encode(key))


def exchange(**params):
    r=requests.post(TOKEN,data=dict(client_id=settings.GOOGLE_CLIENT_ID,
        client_secret=settings.GOOGLE_CLIENT_SECRET,**params),timeout=6)
    r.raise_for_status()
    return r.json()


def google(method,url,access,payload=None,allow=()):
    r=requests.request(method,url,headers={'Authorization':'Bearer '+access},
                       json=payload,timeout=6)
    if r.status_code not in allow:
        r.raise_for_status()
    return r


@api_view(['GET','POST','DELETE'])
def connection(request):
    member=scope(request)
    rows=GoogleConnection.objects.filter(member=member)
    enabled=bool(settings.GOOGLE_CLIENT_ID and settings.GOOGLE_CLIENT_SECRET)
    if request.method=='DELETE':
        OAuthAttempt.objects.filter(member=member).delete()
        rows.delete()
        return Response({'connected':False,'configured':enabled})
    if request.method=='GET':
        link=rows.first()
        return Response(dict(connected=bool(link),configured=enabled,
            problem=link.problem if link else False,checked=link.checked if link else None))
    if not enabled:
        return Response({'detail':'Google OAuth credentials are not configured.'},503)
    if rows.exists():
        sync_member(member.pk)
        return connection_status(member)
    state=secrets.token_urlsafe(32)
    verifier=secrets.token_urlsafe(48)
    challenge=base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip('=')
    OAuthAttempt.objects.filter(member=member).delete()
    OAuthAttempt.objects.create(member=member,digest=digest(state+verifier))
    query=urlencode(dict(client_id=settings.GOOGLE_CLIENT_ID,response_type='code',
        scope=SCOPE,state=state,access_type='offline',prompt='consent',
        code_challenge=challenge,code_challenge_method='S256',
        redirect_uri=settings.ORIGIN+CALLBACK))
    result=Response({'url':'https://accounts.google.com/o/oauth2/v2/auth?'+query})
    result.set_cookie(COOKIE,verifier,max_age=600,httponly=True,secure=request.is_secure(),
                      samesite='Lax',path=CALLBACK)
    result['Cache-Control']='no-store'
    return result


def connection_status(member):
    link=GoogleConnection.objects.get(member=member)
    return Response(dict(connected=True,configured=True,problem=link.problem,checked=link.checked))


@never_cache
def callback(request):
    state=request.GET.get('state','')
    verifier=request.COOKIES.get(COOKIE,'')
    ok=False
    if state and verifier:
        with transaction.atomic():
            attempt=OAuthAttempt.objects.select_for_update().filter(
                digest=digest(state+verifier),created__gte=timezone.now()-timedelta(minutes=10)).first()
            if attempt:
                member=attempt.member
                attempt.delete()
        if attempt and request.GET.get('code') and member.user.is_active:
            try:
                tokens=exchange(code=request.GET['code'],code_verifier=verifier,
                    grant_type='authorization_code',redirect_uri=settings.ORIGIN+CALLBACK)
                encrypted=cipher().encrypt(tokens['refresh_token'].encode()).decode()
                calendar=google('POST',BASE,tokens['access_token'],
                    {'summary':'TalentOrbit AI · '+member.org.name,'timeZone':'UTC'}).json()
                GoogleConnection.objects.create(member=member,calendar_id=calendar['id'],
                    encrypted_token=encrypted)
                sync_member(member.pk)
                ok=True
            except ERRORS:
                pass
    result=HttpResponseRedirect('/?calendar='+('connected' if ok else 'failed'))
    result.delete_cookie(COOKIE,path=CALLBACK)
    result['Referrer-Policy']='no-referrer'
    return result


@transaction.atomic
def sync_member(pk):
    link=GoogleConnection.objects.select_for_update().filter(member_id=pk).first()
    if not link:
        return
    member=link.member
    rows=Interview.objects.filter(host_id=member.user_id,candidate__job__org_id=member.org_id,
                                   end__gte=timezone.now()).select_related('candidate')
    if not member.admin:
        rows=rows.filter(candidate__owner_id=member.user_id)
    url=BASE+'/'+quote(link.calendar_id,safe='')+'/events'
    access=None
    try:
        changed=0
        for item in rows.order_by('start'):
            key=str(item.pk)
            if link.synced.get(key)==item.revision:
                continue
            cancelled=item.status=='Cancelled'
            if cancelled and key not in link.synced:
                continue
            if not access:
                token=cipher().decrypt(link.encrypted_token.encode()).decode()
                access=exchange(grant_type='refresh_token',refresh_token=token)['access_token']
            eid='af'+hashlib.sha256((link.calendar_id+':'+key).encode()).hexdigest()[:32]
            endpoint=url+'/'+eid
            if cancelled:
                google('DELETE',endpoint,access,allow=(404,410))
            else:
                payload=dict(summary=item.title+' · '+item.candidate.name,location=item.location,
                    start={'dateTime':item.start.isoformat()},end={'dateTime':item.end.isoformat()})
                if key in link.synced:
                    google('PUT',endpoint,access,payload)
                else:
                    result=google('POST',url,access,dict(id=eid,**payload),allow=(409,))
                    if result.status_code==409:
                        google('PUT',endpoint,access,payload)
            link.synced[key]=item.revision
            changed+=1
            if changed>=5:
                break
        link.problem=False
    except ERRORS:
        link.problem=True
    link.checked=timezone.now()
    link.save(update_fields=['problem','checked','synced'])
