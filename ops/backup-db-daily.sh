#!/usr/bin/env bash
# Daily consistent backup of ASVELI SQLite database to Google Drive.
# Uses sqlite3 .backup + integrity_check + zstd + rclone copyto + MD5 verification.
# Never deletes remote backups and never logs secrets.
set -Eeuo pipefail

umask 077
export PATH="/usr/local/bin:/usr/bin:/bin:${PATH:-}"
ME_USER="${USER:-${LOGNAME:-$(id -un)}}"
DB="${ASVELI_DB:-$HOME/asveli-shop/backend/data/asveli.db}"
REMOTE_DIR="${ASVELI_DB_REMOTE:-gdrive:AWS-shop-server-backup/asveli-db}"
WORK_DIR="${ASVELI_DB_WORK:-/var/tmp/asveli-db-backup-$ME_USER}"
LOG_DIR="$HOME/.local/state"
LOG_FILE="$LOG_DIR/asveli-db-backup.log"

mkdir -p "$WORK_DIR" "$LOG_DIR"
chmod 700 "$WORK_DIR"

log() {
  printf '%s  %s\n' "$(date -u '+%Y-%m-%dT%H:%M:%SZ')" "$*" | tee -a "$LOG_FILE"
}
trap 'rc=$?; log "ERROR: backup failed at line $LINENO (exit $rc)"; exit $rc' ERR

[ -f "$DB" ] || { log "ERROR: database not found at $DB"; exit 1; }

STAMP="$(date -u '+%Y-%m-%d_%H%M')"
NAME="asveli-${STAMP}.db.zst"
SNAP="$WORK_DIR/asveli-${STAMP}.db"
ZST="$WORK_DIR/$NAME"
trap 'rm -f "$SNAP" "$ZST"' EXIT

sqlite3 "$DB" ".timeout 60000" ".backup '$SNAP'"
CHK="$(sqlite3 "$SNAP" "PRAGMA quick_check;" | head -n 1)"
[ "$CHK" = "ok" ] || { log "ERROR: integrity check failed ($CHK)"; exit 1; }

zstd -q -T0 -9 -f "$SNAP" -o "$ZST"
rm -f "$SNAP"

LOCAL_MD5="$(md5sum "$ZST" | awk '{print $1}')"
BYTES="$(wc -c < "$ZST" | tr -d ' ')"

rclone copyto "$ZST" "$REMOTE_DIR/$NAME" --retries 5 --low-level-retries 10
REMOTE_MD5="$(rclone md5sum "$REMOTE_DIR/$NAME" | awk '{print $1}')"

if [ -z "$REMOTE_MD5" ] || [ "$LOCAL_MD5" != "$REMOTE_MD5" ]; then
  log "ERROR: MD5 mismatch for $NAME (local=$LOCAL_MD5 remote=${REMOTE_MD5:-empty})"
  exit 1
fi

log "OK  $REMOTE_DIR/$NAME  bytes=$BYTES  md5=$LOCAL_MD5"
