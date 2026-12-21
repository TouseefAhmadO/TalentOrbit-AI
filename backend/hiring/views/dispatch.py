from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.response import Response

from hiring.permissions import IsScheduler
from hiring.services.dispatch import process_due_work


@api_view(["POST"])
@authentication_classes([])
@permission_classes([IsScheduler])
def dispatch(request):
    process_due_work()
    return Response({"ok": True})
