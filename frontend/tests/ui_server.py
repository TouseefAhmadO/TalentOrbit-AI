"""Run the built UI against a disposable Django server on a random local port."""

import os
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from wsgiref.simple_server import WSGIRequestHandler, make_server

from django.core.management import call_command
from django.core.wsgi import get_wsgi_application

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(WSGIRequestHandler):
    def log_message(self, *args):
        pass


def run():
    sys.path.insert(0, str(ROOT.parent / "backend"))
    with TemporaryDirectory() as folder:
        os.environ.update(
            DJANGO_SETTINGS_MODULE="settings",
            HIREFLOW_SQLITE=str(Path(folder) / "test.sqlite3"),
            VERCEL="0",
            HIREFLOW_PRODUCTION="0",
            HIREFLOW_MAIL_ORGS="",
            SMTP_HOST="",
            GOOGLE_CLIENT_ID="",
            GOOGLE_CLIENT_SECRET="",
        )
        app = get_wsgi_application()
        call_command("migrate", interactive=False, verbosity=0)
        with make_server("127.0.0.1", 0, app, handler_class=QuietHandler) as server:
            worker = Thread(target=server.serve_forever, daemon=True)
            worker.start()
            try:
                result = subprocess.run(
                    ["node", "tests/browser.mjs", str(server.server_port)], cwd=ROOT
                )
                return result.returncode
            finally:
                server.shutdown()
                worker.join()


if __name__ == "__main__":
    sys.exit(run())
