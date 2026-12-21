from django.db import models


class Organization(models.Model):
    name = models.CharField(max_length=90)


class Membership(models.Model):
    org = models.ForeignKey(Organization, on_delete=models.CASCADE)
    user = models.ForeignKey("auth.User", on_delete=models.CASCADE)
    admin = models.BooleanField(default=False)

    class Meta:
        unique_together = ("org", "user")


class Invitation(models.Model):
    org = models.ForeignKey(Organization, on_delete=models.CASCADE)
    email = models.EmailField(max_length=150)
    digest = models.CharField(max_length=64, unique=True)
    expires = models.DateTimeField()

    class Meta:
        unique_together = ("org", "email")


class Job(models.Model):
    org = models.ForeignKey(Organization, on_delete=models.PROTECT)

    class Meta:
        unique_together = ("org", "title")

    title = models.CharField(max_length=100)
    location = models.CharField(max_length=100)


class Candidate(models.Model):
    owner = models.ForeignKey("auth.User", null=True, on_delete=models.SET_NULL, editable=False)
    job = models.ForeignKey(Job, on_delete=models.PROTECT)
    name = models.CharField(max_length=100)
    email = models.EmailField()
    stage = models.CharField(
        max_length=20,
        choices=[
            (s, s) for s in ("Applied", "Screening", "Interview", "Offer", "Hired", "Rejected")
        ],
        default="Applied",
    )
    skills = models.CharField(max_length=160, blank=True)
    notes = models.TextField(blank=True)
    summary = models.TextField(blank=True)
    applied = models.DateField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["email", "job", "owner"], name="one_application")
        ]


class Interview(models.Model):
    revision = models.PositiveIntegerField(default=0)
    updated = models.DateTimeField(auto_now=True)
    candidate = models.ForeignKey(Candidate, on_delete=models.CASCADE)
    host = models.ForeignKey("auth.User", on_delete=models.PROTECT)
    title = models.CharField(max_length=100)
    start = models.DateTimeField(db_index=True)
    minutes = models.PositiveSmallIntegerField()
    end = models.DateTimeField()
    location = models.CharField(max_length=300, blank=True)
    status = models.CharField(
        max_length=12,
        default="Scheduled",
        choices=[(v, v) for v in ["Scheduled", "Completed", "Cancelled"]],
    )


class CalendarLink(models.Model):
    member = models.OneToOneField(Membership, on_delete=models.CASCADE)
    digest = models.CharField(max_length=64, unique=True)


class Notice(models.Model):
    meeting = models.ForeignKey(Interview, on_delete=models.CASCADE)
    revision = models.PositiveIntegerField()
    kind = models.CharField(max_length=30)
    created = models.DateTimeField(auto_now_add=True)
    seen = models.ManyToManyField(Membership, blank=True)
    subject = models.CharField(max_length=300)
    body = models.TextField()
    recipient = models.EmailField()
    event = models.TextField(blank=True)
    state = models.CharField(max_length=20)
    attempts = models.PositiveSmallIntegerField(default=0)
    due = models.DateTimeField(db_index=True)

    class Meta:
        unique_together = ("meeting", "revision", "kind")


class GoogleConnection(models.Model):
    member = models.OneToOneField(Membership, on_delete=models.CASCADE)
    calendar_id = models.CharField(max_length=300)
    encrypted_token = models.TextField()
    synced = models.JSONField(default=dict)
    problem = models.BooleanField(default=False)
    checked = models.DateTimeField(null=True)


class OAuthAttempt(models.Model):
    member = models.ForeignKey(Membership, on_delete=models.CASCADE)
    digest = models.CharField(max_length=64, unique=True)
    created = models.DateTimeField(auto_now_add=True)
