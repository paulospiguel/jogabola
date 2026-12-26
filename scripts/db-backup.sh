#!/usr/bin/env bash
# Cópia de segurança cifrada da base de dados para um bucket S3/R2 privado.
#
# Variáveis obrigatórias:
#   BACKUP_DATABASE_URL        URL de ligação (só leitura chega)
#   BACKUP_PASSPHRASE          palavra-passe de cifra (guardar também fora do GitHub!)
#   BACKUP_R2_ENDPOINT         ex.: https://<id>.r2.cloudflarestorage.com
#   BACKUP_R2_BUCKET           bucket privado, DIFERENTE do das imagens públicas
#   BACKUP_R2_ACCESS_KEY_ID / BACKUP_R2_SECRET_ACCESS_KEY
# Opcional: BACKUP_PREFIX (omissão: db), BACKUP_LOCAL_ONLY=1 (não envia; teste local)
set -euo pipefail

: "${BACKUP_DATABASE_URL:?BACKUP_DATABASE_URL em falta}"
: "${BACKUP_PASSPHRASE:?BACKUP_PASSPHRASE em falta}"

stamp="$(date -u +%Y%m%dT%H%M%SZ)"
workdir="$(mktemp -d)"
trap 'rm -rf "$workdir"' EXIT
dump="$workdir/jogabola-$stamp.dump"
out="$dump.gpg"

# Formato custom (-Fc): comprimido e restaurável com pg_restore, por tabela.
pg_dump --format=custom --no-owner --no-privileges --file="$dump" "$BACKUP_DATABASE_URL"

gpg --batch --yes --pinentry-mode loopback --symmetric --cipher-algo AES256 \
  --passphrase "$BACKUP_PASSPHRASE" --output "$out" "$dump"

size="$(wc -c <"$out")"
if [ "$size" -lt 1024 ]; then
  echo "Cópia suspeita: só $size bytes" >&2
  exit 1
fi

if [ "${BACKUP_LOCAL_ONLY:-0}" = "1" ]; then
  cp "$out" "./$(basename "$out")"
  echo "Cópia local: $(basename "$out") ($size bytes)"
  exit 0
fi

: "${BACKUP_R2_ENDPOINT:?}" "${BACKUP_R2_BUCKET:?}"
export AWS_ACCESS_KEY_ID="${BACKUP_R2_ACCESS_KEY_ID:?}"
export AWS_SECRET_ACCESS_KEY="${BACKUP_R2_SECRET_ACCESS_KEY:?}"
export AWS_DEFAULT_REGION=auto
key="${BACKUP_PREFIX:-db}/$(date -u +%Y/%m)/$(basename "$out")"
aws s3 cp "$out" "s3://$BACKUP_R2_BUCKET/$key" --endpoint-url "$BACKUP_R2_ENDPOINT" --only-show-errors
echo "Cópia enviada: $key ($size bytes)"
