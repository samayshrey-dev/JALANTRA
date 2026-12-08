#!/usr/bin/env bash
set -euo pipefail

# Wait for PostgreSQL/PostGIS before executing management commands when starting server
if [ -n "${DATABASE_URL:-}" ]; then
  python - <<'PY'
import os, time, sys
from urllib.parse import urlparse
import psycopg2

url = urlparse(os.environ["DATABASE_URL"])
deadline = time.time() + 45
while True:
    try:
        conn = psycopg2.connect(
            dbname=url.path.lstrip("/"),
            user=url.username,
            password=url.password,
            host=url.hostname,
            port=url.port or 5432,
            connect_timeout=3,
        )
        conn.close()
        break
    except Exception as exc:
        if time.time() >= deadline:
            print(f"Database connection timed out: {exc}", file=sys.stderr)
            sys.exit(1)
        time.sleep(2)
PY
fi

if [ "${1:-}" = "python" ] && [ "${2:-}" = "manage.py" ] && [ "${3:-}" = "runserver" ]; then
  python manage.py migrate --noinput
  python manage.py seed_mock_chennai || true
fi

exec "$@"
