import secrets
from time import monotonic
from django.conf import settings
from django.db import transaction
from rest_framework.decorators import api_view,authentication_classes,permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from .communications import deliver_one,reminders
from .google_sync import sync_member
from .models import GoogleConnection


def after_booking(item):
    org_id=item.candidate.job.org_id
    host_id=item.host_id
    def process():
        from .communications import live
        if settings.CLOUD and live(org_id):
            deliver_one(item.pk)
        key=GoogleConnection.objects.filter(member__user_id=host_id,
            member__org_id=org_id).values_list('member_id',flat=True).first()
        if key:
            sync_member(key)
    transaction.on_commit(process,robust=True)


@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
def dispatch(request):
    if len(settings.CRON_SECRET)<32 or not secrets.compare_digest(
            request.headers.get('Authorization','').encode(),('Bearer '+settings.CRON_SECRET).encode()):
        return Response(status=403)
    deadline=monotonic()+30
    reminders()
    for _ in range(30):
        if monotonic()>deadline or not deliver_one():
            break
    for pk in GoogleConnection.objects.order_by('checked').values_list('member_id',flat=True)[:10]:
        if monotonic()>deadline:
            break
        sync_member(pk)
    return Response({'ok':True})
