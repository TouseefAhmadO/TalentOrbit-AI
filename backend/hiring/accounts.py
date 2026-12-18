import secrets
from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.db import IntegrityError, transaction
from rest_framework import serializers
from rest_framework.decorators import api_view, authentication_classes, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.tokens import RefreshToken, TokenError

COOKIE = 'hireflow_refresh'
PATH = '/api/auth/'

def identity(user):
    return dict(id=user.pk, name=user.first_name or user.username, email=user.username,
                role='Recruiter')

class Credentials(serializers.Serializer):
    email = serializers.EmailField(max_length=150)
    password = serializers.CharField(trim_whitespace=False, max_length=256)

    def validate_email(self, email):
        return email.lower()

class Registration(Credentials):
    name = serializers.CharField(max_length=100)

    def validate(self, data):
        user = User(username=data['email'], email=data['email'], first_name=data['name'])
        validate_password(data['password'], user)
        return data

def session(request, user, access, refresh):
    response = Response({'user':identity(user),'access':str(access)})
    response['Cache-Control'] = 'no-store'
    response.set_cookie(COOKIE,str(refresh),max_age=86400,path=PATH,
                        httponly=True,secure=settings.CLOUD or request.is_secure(),samesite='Strict')
    return response

@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
@throttle_classes([AnonRateThrottle])
def auth(request, action):
    # No cross-origin requests: this header requires a CORS preflight.
    if request.headers.get('X-TalentOrbit') != '1':
        return Response({'detail':'Missing request header.'},status=403)
    token = request.COOKIES.get(COOKIE)
    if action == 'logout':
        if token:
            try:
                RefreshToken(token).blacklist()
            except TokenError:
                pass
        response = Response({'ok':True})
        response.delete_cookie(COOKIE,path=PATH,samesite='Strict')
        return response
    if action == 'refresh':
        try:
            if token:
                user = User.objects.get(pk=RefreshToken(token)['user_id'],is_active=True)
                result = TokenRefreshSerializer().validate({'refresh':token})
                return session(request,user,result['access'],result['refresh'])
        except (TokenError, User.DoesNotExist):
            pass
        return Response({'detail':'Sign in again.'},status=401)
    if action not in ('register','login'):
        return Response(status=404)
    form = (Registration if action=='register' else Credentials)(data=request.data)
    form.is_valid(raise_exception=True)
    fields = form.validated_data
    email, password = fields['email'], fields['password']
    if action == 'register':
        code=request.data.get('registration_code','')
        if settings.CLOUD and (not isinstance(code,str) or len(settings.REGISTRATION_CODE)<20 or not secrets.compare_digest(code.encode(),settings.REGISTRATION_CODE.encode())):
            return Response({'detail':'A valid registration code is required.'},status=403)
        if settings.CLOUD and email not in settings.REGISTRATION_EMAILS:
            return Response({'detail':'Registration is limited to approved email addresses.'},status=403)
        if set(request.data)-{'email','password','name','registration_code'}:
            return Response({'detail':'Unexpected registration fields.'},status=400)
        try:
            with transaction.atomic():
                user = User.objects.create_user(username=email,email=email,
                    first_name=fields['name'],password=password)
        except IntegrityError:
            return Response({'detail':'Email already registered.'},status=400)
    else:
        user = authenticate(username=email,password=password)
        if not user:
            return Response({'detail':'Incorrect email or password.'},status=401)
    refresh = RefreshToken.for_user(user)
    return session(request,user,refresh.access_token,refresh)
