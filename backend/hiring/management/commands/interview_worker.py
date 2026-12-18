from time import sleep
from django.core.management.base import BaseCommand
from django.db import close_old_connections
from hiring.communications import reminders,deliver_one

class Command(BaseCommand):
    help='Generate reminders and process queued interview emails.'
    def add_arguments(self,parser):
        parser.add_argument('--once',action='store_true')

    def handle(self,*args,**opts):
        while True:
            close_old_connections()
            reminders()
            for _ in range(50):
                if not deliver_one():
                    break
            if opts['once']:
                return
            sleep(30)
