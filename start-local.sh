#!/bin/sh
set -eu
cd "$(dirname "$0")"
pg=../work/pg
bin="$pg/node_modules/@embedded-postgres/linux-x64/native/bin"
if [ -d "$pg/data" ] && [ -d backend/.pgsocket ]; then
  if ! "$bin/pg_ctl" -D "$pg/data" status >/dev/null; then
    "$bin/pg_ctl" -D "$pg/data" -l "$pg/server.log" -o "-k '$PWD/backend/.pgsocket' -h ''" start
  fi
fi
.venv/bin/python backend/manage.py migrate --noinput
.venv/bin/python backend/manage.py interview_worker &
worker=$!
trap 'kill "$worker" 2>/dev/null || true' EXIT
.venv/bin/python backend/manage.py runserver 127.0.0.1:8210 --noreload
