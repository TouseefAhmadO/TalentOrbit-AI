from datetime import timedelta
from unittest.mock import Mock, patch
from urllib.parse import parse_qs, urlsplit

from django.contrib.auth.models import User
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from .models import Candidate, GoogleConnection, Interview, Job, Membership, Notice, Organization
from .services.google_sync import sync_member


@override_settings(GOOGLE_CLIENT_ID="client", GOOGLE_CLIENT_SECRET="test-secret")
class IntegrationTests(APITestCase):
    def setUp(self):
        self.org = Organization.objects.create(name="Test org")
        self.user = User.objects.create(username="owner@example.test")
        self.m = Membership.objects.create(user=self.user, org=self.org, admin=True)
        self.client.force_authenticate(self.user)
        self.client.credentials(HTTP_X_ORGANIZATION=str(self.org.id))
        job = Job.objects.create(org=self.org, title="Designer", location="Home")
        self.person = Candidate.objects.create(
            job=job, email="candidate@example.test", name="Candidate"
        )

    def test_callback_requires_cookie(self):
        self.assertIn("failed", self.client.get("/api/google/callback/?state=bad&code=test").url)

    @patch("hiring.services.google_sync.google")
    @patch("hiring.services.google_sync.exchange")
    def test_oauth_and_event_lifecycle(self, exchange, google):
        exchange.return_value = {"refresh_token": "test-refresh", "access_token": "test-access"}
        google.return_value = Mock(status_code=200)
        google.return_value.json.return_value = {"id": "dedicated@calendar"}
        url = self.client.post("/api/google/").data["url"]
        state = parse_qs(urlsplit(url).query)["state"][0]
        callback = "/api/google/callback/?state=" + state + "&code=test"
        self.assertIn("connected", self.client.get(callback).url)
        self.assertIn("failed", self.client.get(callback).url)
        self.assertNotIn("test-refresh", GoogleConnection.objects.get().encrypted_token)
        start = timezone.now() + timedelta(days=2)
        item = Interview.objects.create(
            host=self.user,
            candidate=self.person,
            title="Interview",
            start=start,
            end=start + timedelta(hours=1),
            minutes=60,
        )
        sync_member(self.m.pk)
        self.assertEqual(google.call_args.args[0], "POST")
        self.assertNotIn("attendees", google.call_args.args[3])
        count = google.call_count
        sync_member(self.m.pk)
        self.assertEqual(count, google.call_count)
        item.revision += 1
        item.save()
        sync_member(self.m.pk)
        self.assertEqual(google.call_args.args[0], "PUT")
        item.status = "Cancelled"
        item.revision += 1
        item.save()
        sync_member(self.m.pk)
        self.assertEqual(google.call_args.args[0], "DELETE")
        self.client.delete("/api/google/")
        self.assertFalse(GoogleConnection.objects.exists())

    @override_settings(CRON_SECRET="k" * 40)
    def test_scheduler_secret(self):
        self.assertEqual(self.client.post("/api/dispatch/").status_code, 403)
        self.client.credentials(HTTP_AUTHORIZATION="Bearer " + "k" * 40)
        self.assertEqual(self.client.post("/api/dispatch/").status_code, 200)

    @override_settings(
        CLOUD=True,
        EMAIL_HOST="smtp.example.test",
        EMAIL_HOST_USER="user",
        EMAIL_HOST_PASSWORD="test",
        DEFAULT_FROM_EMAIL="hr@example.test",
        EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
    )
    def test_immediate_delivery(self):
        with (
            self.settings(MAIL_ORGS={str(self.org.id)}),
            self.captureOnCommitCallbacks(execute=True),
        ):
            result = self.client.post(
                "/api/interviews/",
                {
                    "candidate": self.person.pk,
                    "title": "Call",
                    "minutes": 30,
                    "start": (timezone.now() + timedelta(days=1)).isoformat(),
                },
                format="json",
            )
            self.assertEqual(result.status_code, 201)
        self.assertEqual(Notice.objects.get().state, "Sent")

    @override_settings(
        CLOUD=True, REGISTRATION_EMAILS={"user@example.test"}, REGISTRATION_CODE="x" * 32
    )
    def test_cloud_access(self):
        self.client.credentials(HTTP_X_TALENTORBIT="1")
        data = dict(name="A", email="user@example.test", password="Code-test-3266!")
        self.assertEqual(
            self.client.post("/api/auth/register/", data, format="json").status_code, 403
        )
        self.assertEqual(
            self.client.post(
                "/api/auth/register/", dict(data, registration_code="x" * 32), format="json"
            ).status_code,
            200,
        )


class SummaryTests(APITestCase):
    def test_central_experience_and_duplicates(self):
        from .extractive import summarize_text

        main = "Built Python applications and deployed Django APIs."
        text = "\n".join(
            [
                "Enjoys reading classical literature.",
                "Managed infrastructure cost estimates.",
                "Led engineering workshops for peers.",
                main,
                main,
                "Maintained Python APIs for retail customers.",
                "Deployed new Django applications weekly.",
                "Send correspondence to private@example.com",
            ]
        )
        result = summarize_text(text)
        self.assertEqual(result.count(main), 1)
        self.assertNotIn("@", result)
        self.assertLessEqual(len(result), 800)

    def test_contact_only(self):
        from .extractive import summarize_text

        self.assertEqual(
            summarize_text("Contact email for job applications is person@example.test"), ""
        )
