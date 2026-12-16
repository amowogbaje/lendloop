#!/usr/bin/env bash
# Pushes server-side secrets into the Convex deployment's environment.
# These never appear in code, only in .env (gitignored) and Convex.
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/load-env.sh
load_env .env

for name in CLERK_JWT_ISSUER_DOMAIN WEBHOOK_HMAC_SECRET AUTOMATION_API_TOKEN N8N_WEBHOOK_URL; do
  docker compose run --rm --no-deps convex-dev npx convex env set "$name" "${!name}"
done
