from .dispatch import after_booking
from .communications import notify
from datetime import timedelta
from django.db import transaction
from django.db.models import Count,Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers
from rest_framework.decorators import api_view
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from .models import Interview, Organization, Job
from .organizations import scope
from .views import visible


class Booking(serializers.ModelSerializer):
    minutes = serializers.IntegerField(min_value=10,max_value=240)
    interviewer = serializers.SerializerMethodField()

    class Meta:
        model = Interview
        fields = ['id','candidate','start','minutes','location','title','status','interviewer','end']
        read_only_fields = ['status','end']

    def get_interviewer(self,row):
        return row.host.first_name or row.host.username


@api_view(['GET','POST','PATCH'])
@transaction.atomic
def interviews(request):
    membership = scope(request)
    if request.method!='GET':
        Organization.objects.select_for_update().get(pk=membership.org_id)
    people = visible(request)
    rows = Interview.objects.filter(candidate__in=people).select_related('host')
    if request.method=='GET':
        return Response(Booking(rows.order_by('start'),many=True).data)
    now = timezone.now()
    instance = None
    if request.method=='PATCH':
        pk = serializers.IntegerField().run_validation(request.data.get('id'))
        instance = get_object_or_404(rows,pk=pk)
        if instance.status != 'Scheduled':
            raise ValidationError('Only scheduled interviews can be changed.')
        status = request.data.get('status')
        if status is not None:
            if status not in ('Cancelled','Completed') or (status=='Completed' and instance.start>now):
                raise ValidationError('Only started interviews can be completed. Check the status.')
            instance.status = status
            instance.revision += 1
            instance.save(update_fields=['status','revision','updated'])
            notify(instance,status)
            after_booking(instance)
            return Response(Booking(instance).data)
    form = Booking(instance,data=request.data,partial=bool(instance))
    form.fields['candidate'].queryset = people
    form.is_valid(raise_exception=True)
    fields = form.validated_data
    start = fields.get('start',getattr(instance,'start',None))
    minutes = fields.get('minutes',getattr(instance,'minutes',None))
    candidate = fields.get('candidate',getattr(instance,'candidate',None))
    host = instance.host if instance else request.user
    if instance and candidate != instance.candidate:
        raise ValidationError('Reschedule the same candidate or create a new interview.')
    if start<=now:
        raise ValidationError('Choose a future start time.')
    end = start+timedelta(minutes=minutes)
    overlaps = Interview.objects.filter(candidate__job__org_id=membership.org_id,
        status='Scheduled',start__lt=end,end__gt=start).filter(Q(host=host)|Q(candidate__email=candidate.email))
    if instance:
        overlaps = overlaps.exclude(pk=instance.pk)
    if overlaps.exists():
        raise ValidationError('The interviewer or candidate already has a booking at that time.')
    saved = form.save(host=host,end=end,revision=instance.revision+1 if instance else 0)
    notify(saved,'Rescheduled' if instance else 'Scheduled')
    after_booking(saved)
    return Response(form.data,200 if instance else 201)


@api_view(['GET'])
def analytics(request):
    m = scope(request)
    people = visible(request)
    jobs = Job.objects.filter(org_id=m.org_id)
    if request.query_params.get('job'):
        pk = serializers.IntegerField().run_validation(request.query_params['job'])
        job = get_object_or_404(jobs,pk=pk)
        people = people.filter(job=job)
        jobs = jobs.filter(pk=pk)
    counts = {r['stage']:r['n'] for r in people.values('stage').annotate(n=Count('id'))}
    events = Interview.objects.filter(candidate__in=people)
    totals = {r['job']:r['n'] for r in people.values('job').annotate(n=Count('id'))}
    return Response(dict(total=sum(counts.values()),stages=counts,
        positions=[dict(name=j.title,count=totals.get(j.pk,0)) for j in jobs.order_by('title')],
        upcoming=events.filter(status='Scheduled',start__gt=timezone.now()).count(),
        completed=events.filter(status='Completed').count(),
        recent=list(people.filter(applied__gte=timezone.now().date()-timedelta(days=13))
            .values('applied').annotate(count=Count('id')).order_by('applied')),
        today=timezone.now().date()))
