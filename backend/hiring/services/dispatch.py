from time import monotonic

from django.conf import settings
from django.db import transaction

from hiring.constants import CALENDAR_BATCH_SIZE, DISPATCH_SECONDS, MAIL_BATCH_SIZE
from hiring.models import GoogleConnection
from hiring.services.notifications import deliver_one, live, reminders

from .google_sync import sync_member


def after_booking(item):
    org_id = item.candidate.job.org_id
    host_id = item.host_id

    def process():

        if settings.CLOUD and live(org_id):
            deliver_one(item.pk)
        key = (
            GoogleConnection.objects.filter(member__user_id=host_id, member__org_id=org_id)
            .values_list("member_id", flat=True)
            .first()
        )
        if key:
            sync_member(key)

    transaction.on_commit(process, robust=True)


def process_due_work():
    deadline = monotonic() + DISPATCH_SECONDS
    reminders()
    for _ in range(MAIL_BATCH_SIZE):
        if monotonic() > deadline or not deliver_one():
            break
    for pk in GoogleConnection.objects.order_by("checked").values_list("member_id", flat=True)[
        :CALENDAR_BATCH_SIZE
    ]:
        if monotonic() > deadline:
            break
        sync_member(pk)
