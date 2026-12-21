"""One-off transfer from an offline Phase 2 SQLite file to an empty migrated PostgreSQL database."""

import json
import os
import sqlite3
import subprocess
import sys
import tempfile
from pathlib import Path

os.chdir(Path(__file__).resolve().parent)
if not os.getenv("PGDATABASE") and not Path(".pgsocket").exists():
    sys.exit("Configure PostgreSQL first.")
if os.getenv("HIREFLOW_SQLITE"):
    sys.exit("Unset HIREFLOW_SQLITE before transferring.")


def run(*args, env=None):
    return subprocess.check_output([sys.executable, "manage.py", *args], env=env)


def records(env=None):
    return json.loads(
        run(
            "dumpdata",
            "auth.user",
            "auth.group",
            "hiring",
            "token_blacklist",
            "--natural-foreign",
            env=env,
        )
    )


if records():
    sys.exit("Target contains data. Transfer cancelled.")
with tempfile.TemporaryDirectory() as temp:
    db = Path(temp) / "copy.sqlite3"
    with sqlite3.connect("file:db.sqlite3?mode=ro", uri=True) as src, sqlite3.connect(db) as dst:
        src.backup(dst)
    source = dict(os.environ, HIREFLOW_SQLITE=str(db))
    run("migrate", "--noinput", env=source)
    expected = records(source)
    fixture = Path(temp) / "phase3.json"
    fixture.write_text(json.dumps(expected))
    print(run("loaddata", str(fixture)).decode())

    def normalized(rows):
        return sorted(json.dumps(row, sort_keys=True) for row in rows)

    if normalized(records()) != normalized(expected):
        sys.exit("Verification failed. Keep source database.")
    from collections import Counter

    print("Verified", Counter(row["model"] for row in expected))
