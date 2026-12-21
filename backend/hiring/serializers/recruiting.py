from rest_framework import serializers

from hiring.constants import MAX_INTERVIEW_MINUTES, MIN_INTERVIEW_MINUTES
from hiring.models import Candidate, Interview, Job


class JobData(serializers.ModelSerializer):
    class Meta:
        model = Job
        fields = ["id", "title", "location"]


class Profile(serializers.ModelSerializer):
    email = serializers.EmailField(max_length=254)

    def validate_email(self, value):
        return value.lower()

    class Meta:
        model = Candidate
        exclude = ["owner"]
        validators = []


class Booking(serializers.ModelSerializer):
    minutes = serializers.IntegerField(
        min_value=MIN_INTERVIEW_MINUTES, max_value=MAX_INTERVIEW_MINUTES
    )
    interviewer = serializers.SerializerMethodField()

    class Meta:
        model = Interview
        fields = [
            "id",
            "candidate",
            "start",
            "minutes",
            "location",
            "title",
            "status",
            "interviewer",
            "end",
        ]
        read_only_fields = ["status", "end"]

    def get_interviewer(self, row):
        return row.host.first_name or row.host.username
