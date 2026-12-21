from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.exceptions import PermissionDenied, ValidationError

from .models import Membership
from .services.candidates import create_job, save_profile
from .services.organizations import change_member, create_workspace


class ServiceBoundaryTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user("admin@example.test")
        self.admin = create_workspace(self.owner, "Example")
        self.member = Membership.objects.create(
            org=self.admin.org, user=User.objects.create_user("member@example.test")
        )

    def test_revoked_admin_cannot_use_stale_membership(self):
        Membership.objects.filter(pk=self.admin.pk).update(admin=False)
        with self.assertRaises(PermissionDenied):
            change_member(self.admin, self.member.user_id, role="Admin")
        self.member.refresh_from_db()
        self.assertFalse(self.member.admin)

    def test_cannot_remove_self(self):
        with self.assertRaises(ValidationError):
            change_member(self.admin, self.owner.pk, role=None)
        self.assertTrue(Membership.objects.filter(pk=self.admin.pk).exists())

    def test_profile_rejects_job_in_another_workspace(self):
        other = create_workspace(self.owner, "Another workspace")
        job = create_job(other, {"title": "Developer", "location": "Remote"})
        with self.assertRaises(ValidationError):
            save_profile(self.admin, {"job": job.pk, "name": "Demo", "email": "demo@example.test"})
