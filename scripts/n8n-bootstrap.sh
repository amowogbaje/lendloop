#!/usr/bin/env bash
# Loads the Convex API credential and the three workflows into the running n8n container.
# The secret is generated from .env at run time and piped in: it is never written to the repo.
#
# Prerequisite: open http://localhost:5678 once and create the n8n owner account
# (the CLI import needs an owner to attach workflows to).
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/load-env.sh
load_env .env
: "${AUTOMATION_API_TOKEN:?Set AUTOMATION_API_TOKEN in .env}"

echo "1/3 Creating the 'LendLoop Convex API' credential (Header Auth)..."
printf '[{"id":"lendloop-convex-api","name":"LendLoop Convex API","type":"httpHeaderAuth","data":{"name":"Authorization","value":"Bearer %s"}}]' \
  "$AUTOMATION_API_TOKEN" |
  docker compose exec -T n8n sh -c \
    'cat > /tmp/cred.json && n8n import:credentials --input=/tmp/cred.json; status=$?; rm -f /tmp/cred.json; exit $status'

echo "2/3 Importing workflows from n8n/workflows/ ..."
docker compose exec -T n8n n8n import:workflow --separate --input=/workflows

echo "3/3 Activating workflows..."
docker compose exec -T n8n n8n update:workflow --all --active=true \
  || echo "Could not activate from the CLI. Open n8n and switch each LendLoop workflow to Active."

docker compose restart n8n
echo "Done. Webhook: http://localhost:5678/webhook/lendloop-request"
