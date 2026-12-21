from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient, APITestCase

from .models import Candidate, Invitation, Job, Membership, Organization


class HiringTests(APITestCase):
    def setUp(self):
        from django.contrib.auth.models import User

        admin = User.objects.create(username="admin")
        org = Organization.objects.create(name="Test")
        Membership.objects.create(user=admin, org=org, admin=True)
        self.client.force_authenticate(admin)
        self.client.credentials(HTTP_X_ORGANIZATION=str(org.pk))
        job = self.client.post(
            "/api/jobs/", {"title": "Engineer", "location": "Remote"}, format="json"
        )
        self.assertEqual(job.status_code, 201)
        self.url = "/api/candidates/"
        self.profile = dict(name="Test Applicant", email="Test@example.com", job=job.data["id"])
        response = self.client.post(self.url, self.profile, format="json")
        self.assertEqual(response.status_code, 201)
        self.detail = self.url + str(response.data["id"]) + "/"

    def test_duplicate(self):
        self.profile["email"] = "test@example.com"
        self.assertEqual(self.client.post(self.url, self.profile, format="json").status_code, 400)

    def test_stage(self):
        self.assertEqual(
            self.client.patch(self.detail, {"stage": "Interview"}, format="json").status_code, 200
        )
        self.assertEqual(Candidate.objects.get().stage, "Interview")

    def test_invalid_stage(self):
        self.assertEqual(
            self.client.patch(self.detail, {"stage": "Invalid"}, format="json").status_code, 400
        )

    def test_invalid_file(self):
        response = self.client.post(
            "/api/summary/", {"file": SimpleUploadedFile("test.pdf", b"bad")}
        )
        self.assertEqual(response.status_code, 400)


class AccountTests(APITestCase):
    def setUp(self):
        self.fields = dict(name="Alex", email="alex@example.com", password="A-dummy_sample_92!")
        self.client.credentials(HTTP_X_TALENTORBIT="1")

    def auth(self, action, **data):
        return self.client.post("/api/auth/" + action + "/", data, format="json")

    def register(self):
        result = self.auth("register", **self.fields)
        self.assertEqual(result.status_code, 200, result.data)
        self.assertEqual(result.data["user"]["role"], "Recruiter")
        self.org = Organization.objects.create(name="Org")
        Membership.objects.create(org=self.org, user_id=result.data["user"]["id"])
        self.client.credentials(
            HTTP_X_ORGANIZATION=str(self.org.pk),
            HTTP_AUTHORIZATION="Bearer " + result.data["access"],
            HTTP_X_TALENTORBIT="1",
        )
        return result

    def test_authentication_required(self):
        for url in ["jobs", "candidates", "team"]:
            self.assertEqual(self.client.get("/api/" + url + "/").status_code, 401)
        self.assertEqual(self.client.post("/api/summary/").status_code, 401)
        self.assertEqual(APIClient().post("/api/auth/refresh/").status_code, 403)

    def test_password_and_admin_injection(self):
        for extra in [dict(password="123"), dict(role="Admin"), dict(is_staff=True)]:
            self.assertEqual(self.auth("register", **(self.fields | extra)).status_code, 400)
        self.assertFalse(User.objects.exists())

    def test_login_and_duplicate(self):
        self.register()
        self.assertEqual(self.auth("register", **self.fields).status_code, 400)
        self.assertEqual(
            self.auth("login", email="alex@example.com", password="bad").status_code, 401
        )
        self.assertEqual(self.auth("login", **self.fields).status_code, 200)

    def test_refresh_rotation_logout(self):
        issued = self.register()
        cookie = "hireflow_refresh"
        self.assertTrue(issued.cookies[cookie]["httponly"])
        old = issued.cookies[cookie].value
        self.assertEqual(self.auth("refresh").status_code, 200)
        fresh = self.client.cookies[cookie].value
        self.client.cookies[cookie] = old
        self.assertEqual(self.auth("refresh").status_code, 401)
        self.client.cookies[cookie] = fresh
        self.assertEqual(self.auth("logout").status_code, 200)
        self.client.cookies[cookie] = fresh
        self.assertEqual(self.auth("refresh").status_code, 401)

    def test_recruiter_scope(self):
        self.register()
        j = Job.objects.create(org=self.org, title="Designer", location="Remote")
        other = User.objects.create(username="other")
        c = Candidate.objects.create(name="Private", job=j, owner=other, email="person@example.com")
        self.assertEqual(self.client.get("/api/candidates/").data, [])
        self.assertEqual(
            self.client.patch(
                f"/api/candidates/{c.pk}/", {"stage": "Hired"}, format="json"
            ).status_code,
            404,
        )
        self.assertEqual(self.client.post("/api/jobs/", {}, format="json").status_code, 403)
        self.assertEqual(self.client.get("/api/team/").status_code, 403)
        self.assertEqual(
            self.client.patch("/api/team/", {"role": "Admin", "id": 1}, format="json").status_code,
            403,
        )
        saved = self.client.post(
            "/api/candidates/",
            dict(job=j.id, name="Test", email="a@example.com", owner=other.id),
            format="json",
        )
        self.assertEqual(saved.status_code, 201)
        self.assertEqual(
            Candidate.objects.get(pk=saved.data["id"]).owner.username, self.fields["email"]
        )

    def test_admin_controls(self):
        ident = self.register().data["user"]["id"]
        manager = APIClient()
        root = User.objects.create(username="admin", is_staff=True)
        manager.force_authenticate(root)
        manager.credentials(HTTP_X_ORGANIZATION=str(self.org.pk))
        Membership.objects.create(org=self.org, user=root, admin=True)

        def role(pk, value):
            return manager.patch("/api/team/", {"id": pk, "role": value}, format="json").status_code

        self.assertEqual(role(root.id, "Recruiter"), 400)
        self.assertEqual(role(ident, "Admin"), 200)
        self.assertEqual(self.client.get("/api/team/").status_code, 200)
        self.assertEqual(role(ident, "Recruiter"), 200)
        self.assertEqual(self.client.get("/api/team/").status_code, 403)

    def test_bootstrap(self):
        from io import StringIO

        from django.core.management import call_command

        self.register()
        call_command("promote_admin", self.fields["email"], self.org.pk, stdout=StringIO())
        self.assertEqual(self.client.get("/api/team/").status_code, 200)


class TenantTests(APITestCase):
    def setUp(self):
        self.a, self.b = Organization.objects.bulk_create(
            [Organization(name="A"), Organization(name="B")]
        )
        self.root = User.objects.create(username="owner@example.com", is_staff=True)
        self.guest = User.objects.create(username="guest@example.com")
        Membership.objects.create(user=self.root, org=self.a, admin=True)
        self.client.force_authenticate(self.root)
        self.client.credentials(HTTP_X_ORGANIZATION=str(self.a.pk))
        self.foreign = Job.objects.create(org=self.b, title="Dev", location="Paris")
        self.person = Candidate.objects.create(
            job=self.foreign, name="Private", email="private@example.com"
        )

    def test_isolation(self):
        for resource in ["jobs", "candidates"]:
            self.assertEqual(self.client.get("/api/" + resource + "/").data, [])
        self.assertEqual(
            self.client.post(
                "/api/jobs/", {"title": "Dev", "location": "London"}, format="json"
            ).status_code,
            201,
        )
        self.assertEqual(
            self.client.patch(
                f"/api/candidates/{self.person.pk}/", {"stage": "Offer"}, format="json"
            ).status_code,
            404,
        )
        self.assertEqual(
            self.client.post(
                "/api/candidates/",
                dict(name="test", email="test@example.com", job=self.foreign.pk),
                format="json",
            ).status_code,
            400,
        )
        self.client.credentials(HTTP_X_ORGANIZATION=str(self.b.pk))
        for url in ["jobs", "candidates", "team", "invites"]:
            self.assertEqual(self.client.get("/api/" + url + "/").status_code, 403)

    def invite(self):
        return self.client.post(
            "/api/invites/", {"email": self.guest.username}, format="json"
        ).data["token"]

    def accept(self, token):
        return self.client.post("/api/accept/", {"token": token}, format="json")

    def test_invitation(self):
        old = self.invite()
        token = self.invite()
        self.assertEqual(self.accept(token).status_code, 400)
        self.client.force_authenticate(self.guest)
        self.assertEqual(self.accept(old).status_code, 400)
        self.assertEqual(self.accept(token).data["role"], "Recruiter")
        self.assertEqual(self.accept(token).status_code, 400)
        self.assertEqual(self.client.get("/api/invites/").status_code, 403)
        self.client.force_authenticate(self.root)
        self.assertEqual(
            self.client.delete("/api/team/", dict(id=self.guest.id), format="json").status_code, 200
        )
        self.client.force_authenticate(self.guest)
        self.assertEqual(self.client.get("/api/jobs/").status_code, 403)

    def test_revoked_expired(self):
        from django.utils.timezone import now

        revoked = self.invite()
        self.client.delete("/api/invites/", {"id": Invitation.objects.get().pk}, format="json")
        expired = self.invite()
        Invitation.objects.update(expires=now())
        self.client.force_authenticate(self.guest)
        for token in [revoked, expired]:
            self.assertEqual(self.accept(token).status_code, 400)

    def test_org_create_rename(self):
        self.client.force_authenticate(self.guest)
        row = self.client.post("/api/organizations/", dict(name="New"), format="json").data
        self.assertEqual(row["role"], "Admin")
        self.client.credentials(HTTP_X_ORGANIZATION=str(row["id"]))
        self.assertEqual(
            self.client.patch("/api/organizations/", dict(name="Updated"), format="json").data[
                "name"
            ],
            "Updated",
        )
        self.assertEqual(len(self.client.get("/api/organizations/").data), 1)


class ScheduleTests(APITestCase):
    def setUp(self):
        from datetime import timedelta

        from django.utils import timezone

        self.user = User.objects.create(username="host@example.com")
        self.org = Organization.objects.create(name="Test")
        Membership.objects.create(user=self.user, org=self.org, admin=True)
        self.client.force_authenticate(self.user)
        self.client.credentials(HTTP_X_ORGANIZATION=str(self.org.pk))
        self.job = Job.objects.create(org=self.org, title="Engineer", location="Remote")
        self.person = Candidate.objects.create(job=self.job, name="Alex", email="alex@example.com")
        self.start = timezone.now() + timedelta(days=1)
        self.data = dict(
            start=self.start.isoformat(), candidate=self.person.pk, title="First round", minutes=45
        )
        self.url = "/api/interviews/"

    def book(self, **changes):
        return self.client.post(self.url, self.data | changes, format="json")

    def test_overlap_and_reschedule(self):
        from datetime import timedelta

        a = self.book()
        self.assertEqual(a.status_code, 201, a.data)
        self.assertEqual(self.book().status_code, 400)
        later = (self.start + timedelta(minutes=45)).isoformat()
        self.assertEqual(
            self.client.patch(
                self.url, dict(id=a.data["id"], start=later), format="json"
            ).status_code,
            200,
        )
        self.assertEqual(self.book().status_code, 201)

    def test_cancel_and_history(self):
        booking = self.book().data
        for status, expected in [("Completed", 400), ("Cancelled", 200), ("Scheduled", 400)]:
            self.assertEqual(
                self.client.patch(
                    self.url, dict(id=booking["id"], status=status), format="json"
                ).status_code,
                expected,
            )
        self.assertEqual(self.book().status_code, 201)
        self.assertEqual(len(self.client.get(self.url).data), 2)

    def test_invalid_times(self):
        self.assertEqual(self.book(minutes=1).status_code, 400)
        self.assertEqual(self.book(start="2020-01-01T12:00:00Z").status_code, 400)

    def test_isolation(self):
        item = self.book().data
        outsider = User.objects.create(username="guest")
        Membership.objects.create(org=self.org, user=outsider)
        self.client.force_authenticate(outsider)
        self.assertEqual(self.client.get(self.url).data, [])
        self.assertEqual(self.book().status_code, 400)
        self.assertEqual(
            self.client.patch(
                self.url, dict(id=item["id"], status="Cancelled"), format="json"
            ).status_code,
            404,
        )
        self.assertEqual(self.client.get("/api/analytics/").data["total"], 0)
        other = Organization.objects.create(name="Other")
        Membership.objects.create(org=other, user=outsider, admin=True)
        self.client.credentials(HTTP_X_ORGANIZATION=str(other.id))
        self.assertEqual(self.client.get(self.url).data, [])
        self.assertEqual(self.book().status_code, 400)
        self.assertEqual(
            self.client.get("/api/analytics/?job=" + str(self.job.id)).status_code, 404
        )

    def test_dashboard(self):
        self.book()
        second = Job.objects.create(org=self.org, title="Test", location="Paris")
        Candidate.objects.create(job=second, name="Other", email="b@example.com", stage="Hired")
        stats = self.client.get("/api/analytics/").data
        self.assertEqual(stats["stages"], {"Applied": 1, "Hired": 1})
        self.assertEqual(stats["upcoming"], 1)
        self.assertEqual(stats["recent"][0]["count"], 2)
        filtered = self.client.get("/api/analytics/?job=" + str(second.pk)).data
        self.assertEqual((filtered["total"], filtered["upcoming"]), (1, 0))

    def test_complete_started_interview(self):
        from datetime import timedelta

        from django.utils.timezone import now

        from .models import Interview

        meeting = Interview.objects.create(
            host=self.user,
            candidate=self.person,
            title="Review",
            start=now() - timedelta(hours=2),
            end=now() - timedelta(hours=1),
            minutes=60,
        )
        result = self.client.patch(self.url, dict(id=meeting.id, status="Completed"), format="json")
        self.assertEqual(result.status_code, 200)
        self.assertEqual(self.client.get("/api/analytics/").data["completed"], 1)

    def test_same_person_different_applications(self):
        self.book()
        other = User.objects.create(username="secondhost")
        Membership.objects.create(org=self.org, user=other, admin=True)
        self.client.force_authenticate(other)
        position = Job.objects.create(org=self.org, title="Analyst", location="Office")
        second = Candidate.objects.create(
            name=self.person.name, email=self.person.email, job=position
        )
        self.assertEqual(self.book(candidate=second.pk).status_code, 400)
        second.email = "unrelated@example.com"
        second.save()
        self.assertEqual(self.book(candidate=second.pk).status_code, 201)

    def test_summary_modes(self):
        from unittest.mock import Mock, patch

        page = Mock()
        page.extract_text.return_value = (
            "Python developer with experience in building web applications."
        )

        def upload():
            return self.client.post(
                "/api/summary/", {"file": SimpleUploadedFile("example.pdf", b"%PDF-fake")}
            )

        with (
            patch("hiring.services.resumes.PdfReader", return_value=Mock(pages=[page])),
            patch("hiring.services.resumes.os.getenv", return_value=None),
            patch("hiring.services.resumes.Path.is_file", return_value=True),
            patch("hiring.services.resumes.subprocess.run") as inference,
        ):
            inference.return_value.stdout = '{"summary":"Builds Python applications."}'
            result = upload().data
            self.assertIn("Qwen", result["mode"])
            self.assertEqual(result["summary"], "Builds Python applications.")
            inference.side_effect = OSError()
            self.assertIn("LexRank", upload().data["mode"])
