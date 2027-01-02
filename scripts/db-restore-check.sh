#!/usr/bin/env bash
# Restaura uma cópia cifrada para uma base DESCARTÁVEL e valida o conteúdo.
# Nunca apontes RESTORE_DATABASE_URL para a base de produção.
#
# Uso: RESTORE_DATABASE_URL=... BACKUP_PASSPHRASE=... scripts/db-restore-check.sh ficheiro.dump.gpg
set -euo pipefail

file="${1:?Indica o ficheiro .dump.gpg}"
: "${RESTORE_DATABASE_URL:?RESTORE_DATABASE_URL em falta}"
: "${BACKUP_PASSPHRASE:?BACKUP_PASSPHRASE em falta}"

host="$(printf '%s' "$RESTORE_DATABASE_URL" | sed -E 's#^[a-z]+://[^@]*@([^:/?]+).*#\1#')"
case "$host" in
  localhost|127.0.0.1|postgres) ;;
  *) echo "Recusado: o destino ($host) não é local/descartável." >&2; exit 1 ;;
esac

workdir="$(mktemp -d)"
trap 'rm -rf "$workdir"' EXIT
gpg --batch --yes --pinentry-mode loopback --passphrase "$BACKUP_PASSPHRASE" \
  --decrypt --output "$workdir/restore.dump" "$file"

pg_restore --no-owner --no-privileges --exit-on-error \
  --dbname="$RESTORE_DATABASE_URL" "$workdir/restore.dump"

tables="$(psql "$RESTORE_DATABASE_URL" -Atc "select count(*) from information_schema.tables where table_schema='public'")"
users="$(psql "$RESTORE_DATABASE_URL" -Atc 'select count(*) from "user"')"
echo "Restauro OK: $tables tabelas, $users utilizadores"
[ "$tables" -gt 10 ] || { echo "Poucas tabelas no restauro" >&2; exit 1; }
