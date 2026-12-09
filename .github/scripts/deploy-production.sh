#!/usr/bin/env bash
set -euo pipefail

: "${CLOUDFLARE_ACCOUNT_ID:?Set the production CLOUDFLARE_ACCOUNT_ID variable}"
: "${D1_DATABASE_ID:?Set the production D1_DATABASE_ID variable}"
: "${CLOUDFLARE_API_TOKEN:?Set the production CLOUDFLARE_API_TOKEN secret}"
: "${OWNER_USERNAME:?Set the production OWNER_USERNAME secret}"
: "${OWNER_PASSWORD_HASH:?Set the production OWNER_PASSWORD_HASH secret}"

if [[ ! "$CLOUDFLARE_ACCOUNT_ID" =~ ^[[:xdigit:]]{32}$ ]]; then
  printf '%s\n' 'CLOUDFLARE_ACCOUNT_ID must be a Cloudflare account ID.' >&2
  exit 1
fi
if [[ ! "$D1_DATABASE_ID" =~ ^[[:xdigit:]]{8}-[[:xdigit:]]{4}-[[:xdigit:]]{4}-[[:xdigit:]]{4}-[[:xdigit:]]{12}$ ]]; then
  printf '%s\n' 'D1_DATABASE_ID must be a database UUID.' >&2
  exit 1
fi
if [[ ! "$OWNER_PASSWORD_HASH" =~ ^[0-9a-f]{32}:[0-9a-f]{64}$ ]]; then
  printf '%s\n' 'OWNER_PASSWORD_HASH must be a lowercase hex salt and hash separated by a colon.' >&2
  exit 1
fi

secrets_dir="$(mktemp -d "${RUNNER_TEMP:-${TMPDIR:-/tmp}}/hez-track-secrets.XXXXXX")"
secrets_file="$secrets_dir/owner.json"
trap 'rm -f -- "$secrets_file"; rmdir -- "$secrets_dir"' EXIT
node -e 'const { OWNER_USERNAME, OWNER_PASSWORD_HASH } = process.env
process.stdout.write(JSON.stringify({ OWNER_USERNAME, OWNER_PASSWORD_HASH }))' > "$secrets_file"

pnpm run build
pnpm exec cf d1 migrations apply "$D1_DATABASE_ID"
pnpm run deploy --prebuilt --no-provision --secrets-file "$secrets_file"
