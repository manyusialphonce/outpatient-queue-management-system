# OQMS Operations Guide

## Environment variables

Root deployment `.env`:
- `POSTGRES_PASSWORD`: strong PostgreSQL password.
- `DATABASE_URL`: connection string using the `db` service hostname.
- `SESSION_SECRET`: random secret of at least 32 characters.
- `CORS_ORIGIN`: exact public frontend origin.
- `TRIAGE_ENABLED`: keep false until hospital protocol approval.
- `OQMS_HTTP_PORT`: host port for the frontend reverse proxy.
- `BOOTSTRAP_EMAIL`, `BOOTSTRAP_NAME`, `BOOTSTRAP_PASSWORD`: temporary one-time admin provisioning only.

Use URL-safe alphanumeric DB passwords or percent-encode reserved characters in `DATABASE_URL`. Never commit real environment files or credentials.

## Docker deployment (Ubuntu / Linux)

1. Install Docker Engine and the Docker Compose plugin.
2. From the repository root, copy `.env.example` to `.env`.
3. Replace all placeholder passwords/secrets. Set `CORS_ORIGIN` to the exact HTTPS origin if TLS is terminated by a trusted reverse proxy.
4. Start the stack:

```bash
docker compose --env-file .env -f infra/docker-compose.yml up -d --build
```

5. Provision the initial administrator once. Put the bootstrap values in the protected deployment environment, then run:

```bash
docker compose --env-file .env -f infra/docker-compose.yml exec backend npm run admin:create
```

6. Remove `BOOTSTRAP_PASSWORD` from `.env` after provisioning and restart the backend.
7. Check API health:

```bash
curl http://localhost:8080/api/v1/health
```

The stack exposes the Nginx frontend on `OQMS_HTTP_PORT`; PostgreSQL is not published to the host. TLS must be provided by a trusted HTTPS reverse proxy/load balancer for production use. Do not expose the plain HTTP port to the public internet.

## Local development

Requirements: Node.js 22 LTS, npm and PostgreSQL 17.

1. Create a PostgreSQL database and least-privilege application user.
2. Copy `backend/.env.example` to `backend/.env`.
3. Set `DATABASE_URL`, a unique `SESSION_SECRET` of at least 32 characters and `CORS_ORIGIN=http://localhost:5173`.
4. Keep `TRIAGE_ENABLED=false` unless an authorised hospital protocol is approved. If enabled, set `TRIAGE_PROTOCOL_VERSION` to the exact version identifier signed off by the hospital; assessments with another version are rejected.
5. Initialise backend:

```bash
cd backend
npm install
npx prisma validate
npx prisma generate
npx prisma migrate deploy
npm run admin:create
npm run dev
```

Set `BOOTSTRAP_EMAIL`, `BOOTSTRAP_NAME` and a strong `BOOTSTRAP_PASSWORD` (14+ characters) in the local backend environment before running `npm run admin:create`. The script refuses to overwrite an existing account. Remove the bootstrap password after provisioning.

6. In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite proxies `/api` and `/socket.io` to `http://localhost:4000`.

## Database lifecycle

For a new database:
1. Configure `DATABASE_URL`.
2. Run `npx prisma validate`.
3. Run `npx prisma generate`.
4. Run `npx prisma migrate deploy`.
5. Run `npm run permissions:seed` to initialise the role-permission catalogue.
6. Provision the initial administrator.
7. Verify `GET /api/v1/health`.

Do not use `prisma db push` as a production migration strategy.

## Public display

A hospital administrator registers a display device. The API returns the device token once. Store the generated display link on the approved TV/browser securely. The token is held in the URL fragment (not sent in the initial HTTP request), then sent as a bearer credential to the API and in Socket.IO authentication. The server stores only a SHA-256 token hash. Revoke a lost or retired device by deactivating it through the admin API.

Public screens may show ticket identifiers, room/counter and approved announcements only.

## Encrypted backup and restore

Backups contain sensitive health-related personal data. Install GPG on the operator host, set `BACKUP_PASSPHRASE` in the protected operator environment, and run:

```bash
bash infra/backup.sh
```

To restore, supply the encrypted backup path:

```bash
bash infra/restore.sh ./private-backups/oqms-YYYYMMDDTHHMMSSZ.dump.gpg
```

Restore prompts for an explicit confirmation and replaces database contents. Perform restore drills in an isolated environment first. Restrict access to backup files, store encrypted off-host copies and set retention according to the hospital-approved policy.

## Production checklist

- TLS for all browser/API traffic.
- Strong secrets from a secret manager.
- PostgreSQL private network, restricted database user and encrypted backups.
- CSRF, RBAC and IDOR review.
- Database migration rehearsal and rollback plan.
- Monitoring, log redaction and incident-response process.
- Hospital acceptance, privacy review and triage governance sign-off.
