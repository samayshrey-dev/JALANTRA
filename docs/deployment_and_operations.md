# JALNETRA — Deployment, Security, Operations & Handover Guide

## 1. Environment Variables Reference

Templates are provided in root [`.env.example`](../.env.example), [`backend/.env.example`](../backend/.env.example), and [`frontend/.env.example`](../frontend/.env.example).

| Variable | Scope | Default / Example | Notes |
| --- | --- | --- | --- |
| `DJANGO_DEBUG` | Backend | `true` (dev) / `false` (prod) | Enables startup secret & `ALLOWED_HOSTS` guards when `false`. |
| `DJANGO_SECRET_KEY` | Backend | *(env required in prod)* | Must be `>= 32` non-placeholder chars when `DJANGO_DEBUG=false`. |
| `ALLOWED_HOSTS` | Backend | `localhost,127.0.0.1,backend` | Wildcard `*` is rejected when `DJANGO_DEBUG=false`. |
| `DATABASE_URL` | Backend | `postgis://...` | Parsed to `django.contrib.gis.db.backends.postgis` with `CONN_HEALTH_CHECKS=True`. |
| `DB_CONNECT_TIMEOUT_S` | Backend | `5` | `psycopg2` connection timeout in seconds. |
| `DB_STATEMENT_TIMEOUT_MS` | Backend | `30000` | PostgreSQL per-statement timeout in milliseconds. |
| `CORS_ALLOWED_ORIGINS` | Backend | `http://localhost:5173,http://127.0.0.1:5173` | Wildcard CORS origins disabled (`CORS_ALLOW_ALL_ORIGINS=False`). |
| `CSRF_TRUSTED_ORIGINS` | Backend | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated HTTPS/dev origins. |
| `JWT_ACCESS_TOKEN_MINUTES` | Backend | `15` | Short-lived access token lifetime; auto-refreshed by SPA. |
| `JWT_REFRESH_TOKEN_DAYS` | Backend | `7` | Rotating refresh tokens; old tokens blacklisted automatically. |
| `ALLOW_DEMO_PUBLIC_WRITES` | Backend | `true` in dev / `false` in prod | Controls anonymous write permission; authenticated `viewer` users remain blocked (`403`) either way. |
| `ALLOW_MOCK_ML` | Backend | `true` in dev / `false` in prod | Controls pre-Phase-5 `mock-stub-v0` inference responses. |
| `VITE_API_BASE_URL` | Frontend | `http://localhost:8000/api/v1` | REST API base URL compiled into Vite bundle. |
| `VITE_USE_MOCK_FALLBACK` | Frontend | `true` | Enables explicit `OFFLINE MOCK FALLBACK` only when API is unreachable (`502/503/504` or network error). |

---

## 2. Production Deployment Architecture

1. **Application Server**: [`docker-compose.prod.yml`](../docker-compose.prod.yml) switches the backend from Django `runserver` to **Gunicorn** (`3` workers, `60s` timeout), disables `DJANGO_DEBUG`, runs `migrate --noinput` + `collectstatic --noinput` (served cleanly via **WhiteNoise** `CompressedStaticFilesStorage`), and enforces strong secrets.
2. **HTTPS & Security Headers**: When `DJANGO_DEBUG=false`, `settings.py` automatically enables:
   - `SECURE_SSL_REDIRECT=True` & `SECURE_PROXY_SSL_HEADER=('HTTP_X_FORWARDED_PROTO', 'https')`
   - `SESSION_COOKIE_SECURE=True`, `CSRF_COOKIE_SECURE=True`, `HttpOnly` flags
   - `SECURE_CONTENT_TYPE_NOSNIFF=True`, `X_FRAME_OPTIONS='DENY'`, `SECURE_REFERRER_POLICY='same-origin'`
   - `SECURE_HSTS_SECONDS=31536000` & `SECURE_HSTS_INCLUDE_SUBDOMAINS=True`
   - Place TLS termination (Nginx, Caddy, Cloud Load Balancer) in front of Gunicorn (`8000`) and the static Vite `frontend/dist/` bundle.
3. **Logging Hygiene**: [`jalnetra_backend/logging_utils.py`](../backend/jalnetra_backend/logging_utils.py) attaches `SensitiveDataFilter` across root, Django, and `jalnetra.*` loggers to redact `Bearer <jwt>`, `password=...`, and `refresh=...` strings before output.

---

## 3. JWT Storage & XSS Security Trade-Off

- **Current Architecture**: Because JALNETRA's frontend (`Vite SPA`) and backend (`DRF`) run across separate origins in local and decoupled deployments, the frontend stores the current session (`access`, `refresh`, `user`) under `localStorage` (`jalnetra_auth_session_v1`), uses short **15-minute** access lifetimes + rotating refresh tokens + `/auth/logout/` blacklisting, and escapes dynamic GeoJSON tooltip HTML (`ChennaiRiskMap.jsx`).
- **XSS Risk Consideration**: Any browser-accessible storage (`localStorage` or `sessionStorage`) is readable by injected third-party JavaScript if an XSS vulnerability is introduced.
- **Mitigation & Upgrade Path**:
  1. Never render untrusted HTML via `dangerouslySetInnerHTML` or unescaped Leaflet `bindTooltip` strings.
  2. Enforce a strict `Content-Security-Policy` (CSP) at the reverse proxy (`default-src 'self'`, disallowing inline scripts).
  3. For high-compliance public internet deployments, serve SPA + Django behind a unified origin or BFF proxy and migrate `refresh` tokens into `HttpOnly; Secure; SameSite=Lax` cookies while keeping `access` strictly in React memory.

---

## 4. Database Backup & Restore (PostgreSQL 16 + PostGIS 3.4)

> Never execute destructive restores against active datasets without taking a verified custom-format (`-Fc`) dump first.

### Backup Existing PostGIS Database

```powershell
# Compressed binary dump preserving PostGIS geometries, SRIDs, indexes, users, and audit logs
$ts = Get-Date -Format "yyyyMMdd_HHmmss"
docker compose exec -T db pg_dump -U jalnetra_user -d jalnetra_db -Fc --no-owner > "jalnetra_backup_$ts.dump"
```

### Restore Backup to Clean Database

```powershell
# Verify target DB exists with PostGIS extension enabled, then restore atomically
Get-Content -Raw -Encoding Byte "jalnetra_backup_YYYYMMDD_HHMMSS.dump" | docker compose exec -T db pg_restore -U jalnetra_user -d jalnetra_db --clean --if-exists --no-owner
```

*(Alternatively from Linux/WSL shell: `docker compose exec -T db pg_restore -U jalnetra_user -d jalnetra_db --clean --if-exists --no-owner < jalnetra_backup.dump`.)*

---

## 5. Docker Startup & Troubleshooting

- **Backend container waiting on DB**: Check `docker compose ps` and `docker compose logs db`. `entrypoint.sh` waits up to 45s for PostgreSQL port `5432`.
- **Health vs Readiness**:
  - `GET /api/v1/health/` checks live `PostGIS_Version()` and `GDAL` (`200 ok` / `503 degraded`).
  - `GET /api/v1/ready/` checks DB connectivity, `PostGIS`, `GDAL`, and confirms zero pending Django migrations (`200 ready` / `503 not_ready`).
- **Windows OneDrive + Vitest/Build**: Always avoid running `vite build` concurrently with `vitest run` on Windows; run Vite production builds after tests exit.

---

## 6. Member 2 Completion Summary vs. Member 1 ML Dependencies

| Component | Status | Owner / Next Action |
| --- | --- | --- |
| React + Vite Frontend (All 12 routes, RBAC, Charts, Leaflet Maps) | Complete | Member 2 — production ready |
| Django + DRF + PostGIS + Verified Chennai Datasets & Indexes | Complete | Member 2 — migrated & indexed |
| JWT Auth lifecycle, 3-role RBAC & BIS Observation Alert Audit Trail | Complete | Member 2 — tested (`pytest` + Vitest) |
| Trained Groundwater, Scarcity, Flood & Contamination ML Models | Pending | **Member 1** — place artifacts in `ml_integration/artifacts/`, register `ModelVersion(is_active=True)`, implement model loaders inside `apps/ml_engine/interfaces.py`, and flip `ALLOW_MOCK_ML=false`. |
