#!/usr/bin/env bash
set -euo pipefail
FILE="${1:?Usage: restore.sh path/to/oqms-backup.dump.gpg}"
: "${BACKUP_PASSPHRASE:?Set BACKUP_PASSPHRASE in the protected operator environment}"
test -f "$FILE"
echo "WARNING: this replaces data in the configured OQMS database."
read -r -p "Type RESTORE to continue: " CONFIRM
test "$CONFIRM" = "RESTORE"
gpg --batch --quiet --decrypt --passphrase "$BACKUP_PASSPHRASE" "$FILE" \
  | docker compose -f infra/docker-compose.yml exec -T db pg_restore -U oqms -d oqms --clean --if-exists --no-owner
echo "Restore command completed. Verify application health and data integrity."
