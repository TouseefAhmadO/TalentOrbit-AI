from rest_framework import serializers


class WorkspaceSerializer(serializers.Serializer):
    id = serializers.IntegerField(source="org_id")
    name = serializers.CharField(source="org.name")
    role = serializers.SerializerMethodField()

    def get_role(self, member):
        return "Admin" if member.admin else "Recruiter"


class TeamMemberSerializer(serializers.Serializer):
    id = serializers.IntegerField(source="user_id")
    name = serializers.SerializerMethodField()
    email = serializers.CharField(source="user.username")
    role = serializers.SerializerMethodField()
    locked = serializers.SerializerMethodField()

    def get_name(self, member):
        return member.user.first_name or member.user.username

    def get_role(self, member):
        return "Admin" if member.admin else "Recruiter"

    def get_locked(self, member):
        return member.user_id == self.context["user_id"]
