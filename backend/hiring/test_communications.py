from datetime import timedelta
from unittest.mock import patch

from django.contrib.auth.models import User
from django.core import mail
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APIClient, APITestCase

from .models import Candidate, Interview, Job, Membership, Notice, Organization
from .services.notifications import deliver_one, reminders


@override_settings(MAIL_ORGS=set(), EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
class CommunicationTests(APITestCase):
    def setUp(self):
        self.org = Organization.objects.create(name="Studio")
        self.admin = User.objects.create(username="admin@example.test")
        self.member = Membership.objects.create(org=self.org, user=self.admin, admin=True)
        self.client.force_authenticate(self.admin)
        self.client.credentials(HTTP_X_ORGANIZATION=str(self.org.pk))
        job = Job.objects.create(title="Designer", org=self.org, location="Remote")
        self.candidate = Candidate.objects.create(job=job, name="Ali", email="ali@example.test")
        self.url = "/api/interviews/"
        self.inbox = "/api/notifications/"
        self.link = "/api/calendar/"
        self.smtp = override_settings(
            MAIL_ORGS={str(self.org.pk)}, EMAIL_HOST="test", DEFAULT_FROM_EMAIL="hr@example.test"
        )

    def book(self):
        start = timezone.now() + timedelta(days=3)
        data = dict(
            title="Interview", start=start.isoformat(), candidate=self.candidate.pk, minutes=30
        )
        result = self.client.post(self.url, data, format="json")
        self.assertEqual(result.status_code, 201)
        return result.data["id"]

    def test_read_and_scope(self):
        self.book()
        self.assertEqual(self.client.get(self.inbox).data["unread"], 1)
        self.assertEqual(
            self.client.patch(self.inbox, {"id": "all"}, format="json").data["unread"], 0
        )
        self.assertEqual(Notice.objects.get().state, "Preview")
        self.assertFalse(deliver_one())
        other = User.objects.create(username="other@example.test")
        m = Membership.objects.create(org=self.org, user=other)
        self.client.force_authenticate(other)
        self.assertEqual(self.client.get(self.inbox).data["items"], [])
        m.admin = True
        m.save()
        self.assertEqual(self.client.get(self.inbox).data["unread"], 1)

    def test_calendar_changes_and_revocation(self):
        pk = self.book()
        link = self.client.post(self.link).data["path"]
        anon = APIClient()
        self.assertIn(b"SEQUENCE:0", anon.get(link).content)
        self.client.patch(self.url, dict(id=pk, title="Next round"), format="json")
        self.assertIn(b"SUMMARY:Next round", anon.get(link).content)
        self.client.patch(self.url, dict(id=pk, status="Cancelled"), format="json")
        self.assertIn(b"STATUS:CANCELLED", anon.get(link).content)
        self.assertIn(b"SEQUENCE:2", anon.get(link).content)
        replacement = self.client.post(self.link).data["path"]
        self.assertEqual(anon.get(link).status_code, 404)
        self.client.delete(self.link)
        self.assertEqual(anon.get(replacement).status_code, 404)
        third = self.client.post(self.link).data["path"]
        self.member.delete()
        self.assertEqual(anon.get(third).status_code, 404)

    def test_invite_update_cancel(self):
        with self.smtp:
            pk = self.book()
            deliver_one()
            for changes in [dict(title="Updated"), dict(status="Cancelled")]:
                self.client.patch(self.url, dict(id=pk, **changes), format="json")
                deliver_one()
            self.assertEqual(len(mail.outbox), 3)
            self.assertEqual(mail.outbox[0].to, ["ali@example.test"])
            self.assertIn(
                "METHOD:CANCEL", mail.outbox[-1].attachments[0].get_payload(decode=True).decode()
            )
            self.assertEqual(Notice.objects.filter(state="Sent").count(), 3)
            self.assertFalse(deliver_one())

    def test_reminders_once(self):
        pk = self.book()
        now = timezone.now()
        Interview.objects.filter(pk=pk).update(
            start=now + timedelta(hours=23), updated=now - timedelta(hours=2)
        )
        reminders()
        reminders()
        self.assertEqual(Notice.objects.filter(kind="24-hour reminder").count(), 1)
        Interview.objects.filter(pk=pk).update(start=now + timedelta(minutes=45))
        reminders()
        reminders()
        self.assertEqual(Notice.objects.filter(kind="1-hour reminder").count(), 1)
        self.client.patch(self.url, dict(id=pk, status="Cancelled"), format="json")
        reminders()
        self.assertEqual(Notice.objects.count(), 4)

    def test_stale_and_retry(self):
        with self.smtp:
            pk = self.book()
            self.client.patch(self.url, dict(id=pk, title="New"), format="json")
            deliver_one()
            self.assertEqual(Notice.objects.first().state, "Superseded")
            with patch("hiring.services.notifications.EmailMessage.send", side_effect=OSError()):
                for _ in range(3):
                    Notice.objects.update(due=timezone.now())
                    deliver_one()
            self.assertEqual(Notice.objects.last().state, "Failed")
