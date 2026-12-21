from django.core.management.base import BaseCommand, CommandError

from hiring.models import Membership


class Command(BaseCommand):
    help = "Promote an existing organization member."

    def add_arguments(self, parser):
        parser.add_argument("email")
        parser.add_argument("organization", type=int)

    def handle(self, *args, **opts):
        if not Membership.objects.filter(
            org_id=opts["organization"], user__username=opts["email"].lower()
        ).update(admin=True):
            raise CommandError("No such organization member.")
