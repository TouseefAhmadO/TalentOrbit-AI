from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers
from rest_framework.decorators import api_view
from rest_framework.response import Response

from hiring.models import Invitation, Membership
from hiring.permissions import scope
from hiring.serializers.organizations import TeamMemberSerializer, WorkspaceSerializer
from hiring.services.invitations import accept_invite, issue_invite
from hiring.services.organizations import change_member, create_workspace


@api_view(["GET", "POST", "PATCH"])
def organizations(request):
    if request.method == "GET":
        memberships = (
            Membership.objects.filter(user=request.user).select_related("org").order_by("id")
        )
        return Response(WorkspaceSerializer(memberships, many=True).data)
    name = serializers.CharField(max_length=90).run_validation(request.data.get("name"))
    if request.method == "POST":
        member = create_workspace(request.user, name)
        return Response(WorkspaceSerializer(member).data, 201)
    member = scope(request, admin=True)
    member.org.name = name
    member.org.save(update_fields=["name"])
    return Response(WorkspaceSerializer(member).data)


@api_view(["GET", "PATCH", "DELETE"])
def team(request):
    member = scope(request, admin=True)
    if request.method != "GET":
        role = None
        if request.method == "PATCH":
            role = serializers.ChoiceField(["Admin", "Recruiter"]).run_validation(
                request.data.get("role")
            )
        change_member(member, request.data.get("id"), role=role)
    rows = Membership.objects.filter(org_id=member.org_id).select_related("user").order_by("id")
    return Response(
        TeamMemberSerializer(rows, many=True, context={"user_id": request.user.pk}).data
    )


@api_view(["GET", "POST", "DELETE"])
@transaction.atomic
def invites(request):
    member = scope(request, True)
    rows = Invitation.objects.filter(org_id=member.org_id)
    if request.method == "POST":
        email = (
            serializers.EmailField(max_length=150).run_validation(request.data.get("email")).lower()
        )
        return Response({"token": issue_invite(member, email)}, 201)
    if request.method == "DELETE":
        pk = serializers.IntegerField().run_validation(request.data.get("id"))
        get_object_or_404(rows, id=pk).delete()
    return Response(
        list(
            rows.filter(expires__gt=timezone.now()).values("id", "email", "expires").order_by("id")
        )
    )


@api_view(["POST"])
@transaction.atomic
def accept(request):
    token = serializers.CharField(max_length=100).run_validation(request.data.get("token"))
    return Response(WorkspaceSerializer(accept_invite(request.user, token)).data)
