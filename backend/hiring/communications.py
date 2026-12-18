from datetime import timedelta, timezone as tz
from email.mime.text import MIMEText
import secrets
from django.conf import settings
from django.core.mail import EmailMessage
from django.db import transaction
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.views.decorators.cache import never_cache
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError
from .models import CalendarLink, Interview, Notice
from .organizations import scope, digest
from .views import visible


def live(org):
    return bool(str(org) in settings.MAIL_ORGS and settings.EMAIL_HOST and settings.DEFAULT_FROM_EMAIL and (not settings.CLOUD or (settings.EMAIL_HOST_USER and settings.EMAIL_HOST_PASSWORD)))


def utc(value):
    return value.astimezone(tz.utc).strftime('%Y%m%dT%H%M%SZ')


def clean(text):
    return ' '.join(text.split())


def escape(text):
    return clean(text).replace('\\','\\\\').replace(';','\\;').replace(',','\\,')


def fold(line):
    parts = ['']
    for char in line:
        if len((parts[-1]+char).encode())>75:
            parts.append(' ')
        parts[-1]+=char
    return '\r\n'.join(parts)


def calendar(events,method=None):
    lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//TalentOrbit AI//Interviews//EN']
    if method:
        lines.append('METHOD:'+method)
    else:
        lines.append('X-WR-CALNAME:TalentOrbit AI interviews')
    for item in events:
        cancelled = item.status=='Cancelled'
        title = item.title if method else item.title+' – '+item.candidate.name
        lines.extend(['BEGIN:VEVENT',f'UID:hireflow-{item.pk}@localhost',
            'SEQUENCE:'+str(item.revision),'DTSTAMP:'+utc(item.updated),
            'DTSTART:'+utc(item.start),'DTEND:'+utc(item.end),
            'SUMMARY:'+escape(title),'LOCATION:'+escape(item.location),
            'STATUS:'+('CANCELLED' if cancelled else 'CONFIRMED')])
        if method:
            lines += ['ORGANIZER:mailto:'+(settings.DEFAULT_FROM_EMAIL or 'preview@example.invalid'),
                      'ATTENDEE:mailto:'+item.candidate.email]
        lines.append('END:VEVENT')
    return '\r\n'.join(map(fold,lines+['END:VCALENDAR','']))


@never_cache
def feed(request,token):
    link = get_object_or_404(CalendarLink.objects.select_related('member'),
                             digest=digest(token),member__user__is_active=True)
    member = link.member
    rows = Interview.objects.filter(candidate__job__org_id=member.org_id)
    if not member.admin:
        rows = rows.filter(candidate__owner_id=member.user_id)
    content = calendar(rows.select_related('candidate').order_by('start'))
    response = HttpResponse(content,content_type='text/calendar; charset=utf-8')
    response['Referrer-Policy']='no-referrer'
    response['X-Robots-Tag']='noindex'
    return response


@api_view(['GET','POST','DELETE'])
def links(request):
    member = scope(request)
    if request.method=='POST':
        token = secrets.token_urlsafe(32)
        CalendarLink.objects.update_or_create(member=member,defaults={'digest':digest(token)})
        return Response({'path':f'/calendar/{token}.ics'})
    rows = CalendarLink.objects.filter(member=member)
    if request.method=='DELETE':
        rows.delete()
    return Response({'active':rows.exists()})


def notify(item,kind):
    person = item.candidate
    job = person.job
    is_live = live(job.org_id)
    state = 'Queued' if is_live else 'Preview'
    if kind=='Completed':
        state = 'In-app only'
    method = 'CANCEL' if kind=='Cancelled' else 'REQUEST'
    when = item.start.astimezone(tz.utc).strftime('%a, %d %b %Y at %H:%M UTC')
    location = '' if kind=='Cancelled' else '\nLocation: '+(clean(item.location) or 'To be confirmed')
    subject = clean(f'{kind} · {item.title} · {job.org.name}')
    body = (f'Hello {clean(person.name)},\n\n{clean(job.title)} — {clean(item.title)}\n'
            f'{kind}: {when} ({item.minutes} minutes){location}\n\n'
            f'Interviewer: {clean(item.host.first_name) or "Hiring team"}\n{clean(job.org.name)}')
    event = calendar([item],method) if kind in ('Scheduled','Rescheduled','Cancelled') else ''
    Notice.objects.get_or_create(meeting=item,revision=item.revision,kind=kind,
        defaults=dict(state=state,due=timezone.now(),subject=subject,body=body,
                      recipient=person.email,event=event))


def reminders():
    now=timezone.now()
    for minutes,label in [(1440,'24-hour reminder'),(60,'1-hour reminder')]:
        boundary=now+timedelta(minutes=minutes)
        rows=Interview.objects.filter(status='Scheduled',start__gt=now,start__lte=boundary,
            updated__lte=boundary-timedelta(minutes=minutes)).select_related('candidate__job__org','host')
        for item in rows:
            if item.updated <= item.start-timedelta(minutes=minutes) and (
                    minutes==60 or item.start>now+timedelta(hours=1)):
                notify(item,label)


@transaction.atomic
def deliver_one(meeting_id=None):
    now=timezone.now()
    pending=Notice.objects.select_for_update(skip_locked=True).filter(
        state="Queued",due__lte=now).order_by("pk")
    row=(pending.filter(meeting_id=meeting_id) if meeting_id else pending).first()
    if not row:
        return False
    item=row.meeting
    if (row.revision!=item.revision or row.recipient!=item.candidate.email
            or (item.start<=now and row.kind!='Cancelled')):
        row.state='Superseded'
    elif not live(item.candidate.job.org_id):
        row.state='Preview'
    else:
        row.attempts+=1
        try:
            message=EmailMessage(row.subject,row.body,to=[row.recipient])
            if row.event:
                attachment=MIMEText(row.event,'calendar','utf-8')
                attachment.set_param('method','CANCEL' if row.kind=='Cancelled' else 'REQUEST')
                attachment.add_header('Content-Disposition','attachment',filename='interview.ics')
                message.attach(attachment)
            if message.send()!=1:
                raise OSError('Not accepted')
            row.state='Sent'
        except Exception:
            row.state='Failed' if row.attempts>=3 else 'Queued'
            row.due=now+timedelta(minutes=2**row.attempts)
    row.save(update_fields=['state','attempts','due'])
    return True


@api_view(['GET','PATCH'])
def notices(request):
    member=scope(request)
    rows=Notice.objects.filter(meeting__candidate__in=visible(request)).order_by('-id')
    if request.method=='PATCH':
        pk=request.data.get('id')
        if pk=='all':
            member.notice_set.add(*rows.exclude(seen=member))
        elif type(pk) is int:
            get_object_or_404(rows,pk=pk).seen.add(member)
        else:
            raise ValidationError('Invalid notification.')
    unread=rows.exclude(seen=member)
    ids=set(unread.values_list('pk',flat=True))
    result=[dict(id=n.pk,subject=n.subject,body=n.body,recipient=n.recipient,
                 state=n.state,created=n.created,unread=n.pk in ids) for n in rows[:60]]
    return Response(dict(items=result,unread=len(ids),live=live(member.org_id)))
