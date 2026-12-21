from rest_framework.decorators import api_view
from rest_framework.response import Response

from hiring.models import Interview
from hiring.permissions import scope, visible_candidates
from hiring.serializers.recruiting import Booking
from hiring.services.analytics import hiring_stats
from hiring.services.interviews import save_interview


@api_view(["GET", "POST", "PATCH"])
def interviews(request):
    member = scope(request)
    if request.method == "GET":
        rows = (
            Interview.objects.filter(candidate__in=visible_candidates(member))
            .select_related("host")
            .order_by("start")
        )
        return Response(Booking(rows, many=True).data)
    updating = request.method == "PATCH"
    item = save_interview(member, request.data, updating=updating)
    return Response(Booking(item).data, 200 if updating else 201)


@api_view(["GET"])
def analytics(request):
    return Response(hiring_stats(scope(request), request.query_params.get("job")))
