#!/usr/bin/env bash
set -euo pipefail
: "${BACKUP_PASSPHRASE:?Set BACKUP_PASSPHRASE in the protected operator environment}"
BACKUP_DIR="${BACKUP_DIR:-./private-backups}"
mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT="$BACKUP_DIR/oqms-$STAMP.dump.gpg"
docker compose -f infra/docker-compose.yml exec -T db pg_dump -U oqms -d oqms -Fc \
  | gpg --batch --yes --symmetric --cipher-algo AES256 --passphrase "$BACKUP_PASSPHRASE" --output "$OUT"
chmod 600 "$OUT"
echo "Encrypted backup created: $OUT"
