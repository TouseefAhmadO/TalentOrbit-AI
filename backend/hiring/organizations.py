import hashlib
import secrets
from datetime import timedelta
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers
from rest_framework.decorators import api_view
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from .models import Organization, Membership, Invitation

def scope(request, admin=False):
    key = request.headers.get('X-Organization','')
    if not key.isdecimal() or len(key)>18:
        raise PermissionDenied('Select an organization.')
    m = Membership.objects.filter(user=request.user,org_id=int(key)).first()
    if not m or (admin and not m.admin):
        raise PermissionDenied('Organization access denied.')
    return m

def workspace(m):
    return dict(id=m.org_id,name=m.org.name,role='Admin' if m.admin else 'Recruiter')

@api_view(['GET','POST','PATCH'])
@transaction.atomic
def organizations(request):
    if request.method=='GET':
        return Response([workspace(m) for m in Membership.objects.filter(
            user=request.user).select_related('org').order_by('id')])
    name = serializers.CharField(max_length=90).run_validation(request.data.get('name'))
    if request.method=='POST':
        org = Organization.objects.create(name=name)
        return Response(workspace(Membership.objects.create(org=org,user=request.user,admin=True)),201)
    m = scope(request,True)
    m.org.name = name
    m.org.save(update_fields=['name'])
    return Response(workspace(m))

@api_view(['GET','PATCH','DELETE'])
@transaction.atomic
def team(request):
    m = scope(request,True)
    members = Membership.objects.filter(org_id=m.org_id)
    if request.method!='GET':
        Organization.objects.select_for_update().get(pk=m.org_id)
        scope(request,True)
        pk = request.data.get('id')
        if type(pk) is not int or pk==request.user.pk:
            raise ValidationError('Choose another member.')
        target = get_object_or_404(members,user_id=pk)
        if request.method=='DELETE':
            target.delete()
        else:
            role = serializers.ChoiceField(['Admin','Recruiter']).run_validation(request.data.get('role'))
            target.admin = role=='Admin'
            target.save(update_fields=['admin'])
    return Response([dict(id=row.user_id,name=row.user.first_name or row.user.username,
        email=row.user.username,role='Admin' if row.admin else 'Recruiter',
        locked=row.user_id==request.user.pk)
        for row in members.select_related('user').order_by('id')])

def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()

@api_view(['GET','POST','DELETE'])
@transaction.atomic
def invites(request):
    m = scope(request,True)
    rows = Invitation.objects.filter(org_id=m.org_id)
    if request.method=='POST':
        email = serializers.EmailField(max_length=150).run_validation(request.data.get('email')).lower()
        if Membership.objects.filter(org_id=m.org_id,user__username=email).exists():
            raise ValidationError('Already a member.')
        token = secrets.token_urlsafe(32)
        rows.update_or_create(org_id=m.org_id,email=email,defaults=dict(digest=digest(token),
            expires=timezone.now()+timedelta(days=7)))
        return Response({'token':token},201)
    if request.method=='DELETE':
        pk = serializers.IntegerField().run_validation(request.data.get('id'))
        get_object_or_404(rows,id=pk).delete()
    return Response(list(rows.filter(expires__gt=timezone.now()).values('id','email','expires').order_by('id')))

@api_view(['POST'])
@transaction.atomic
def accept(request):
    token = serializers.CharField(max_length=100).run_validation(request.data.get('token'))
    invite = Invitation.objects.select_for_update().filter(digest=digest(token),
        email=request.user.username,expires__gt=timezone.now()).first()
    if not invite:
        raise ValidationError('Invalid or expired link. Sign in with the invited email.')
    m,_ = Membership.objects.get_or_create(user=request.user,org=invite.org)
    invite.delete()
    return Response(workspace(m))
