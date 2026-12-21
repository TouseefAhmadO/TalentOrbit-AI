from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response

from hiring.models import Job
from hiring.permissions import scope, visible_candidates
from hiring.serializers.recruiting import JobData, Profile
from hiring.services.candidates import create_job, save_profile
from hiring.services.resumes import summarize_resume


@api_view(["GET", "POST"])
def jobs(request):
    member = scope(request, admin=request.method == "POST")
    if request.method == "POST":
        return Response(JobData(create_job(member, request.data)).data, 201)
    rows = Job.objects.filter(org_id=member.org_id).order_by("id")
    return Response(JobData(rows, many=True).data)


@api_view(["GET", "POST"])
def candidates(request):
    member = scope(request)
    if request.method == "POST":
        return Response(Profile(save_profile(member, request.data)).data, 201)
    return Response(Profile(visible_candidates(member).order_by("id"), many=True).data)


@api_view(["PATCH"])
def detail(request, pk):
    member = scope(request)
    instance = get_object_or_404(visible_candidates(member), pk=pk)
    return Response(Profile(save_profile(member, request.data, instance)).data)


@api_view(["POST"])
@parser_classes([MultiPartParser])
def summarize(request):
    scope(request)
    return Response(summarize_resume(request.FILES.get("file")))
