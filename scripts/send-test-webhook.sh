#!/usr/bin/env bash
# Sends a correctly SIGNED test event straight to n8n (bypasses Convex).
#   ./scripts/send-test-webhook.sh            -> expect 200 {"ok":true,"delivery":"mock_logged"}
#   ./scripts/send-test-webhook.sh --tamper   -> body changed after signing, expect 401
#   ./scripts/send-test-webhook.sh --stale    -> timestamp 10 minutes old, expect 401
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/load-env.sh
load_env .env
URL="${TEST_WEBHOOK_URL:-http://localhost:5678/webhook/lendloop-request}"

EVENT_ID="test:$(date +%s)"
BODY='{"eventId":"'"$EVENT_ID"'","type":"request.status_changed","requestId":"test","status":"approved","toolName":"Cordless drill","startDate":"2030-01-10","endDate":"2030-01-12","recipientRole":"borrower","recipient":{"name":"Sam","email":"sam@example.com"},"counterpartyName":"Alex"}'
TS=$(( $(date +%s) * 1000 ))
[ "${1:-}" = "--stale" ] && TS=$(( TS - 600000 ))
SIG=$(printf '%s.%s' "$TS" "$BODY" | openssl dgst -sha256 -hmac "$WEBHOOK_HMAC_SECRET" -hex | sed 's/^.* //')
[ "${1:-}" = "--tamper" ] && BODY="${BODY/Cordless drill/Stolen drill}"

curl -sS -w '\nHTTP %{http_code}\n' -X POST "$URL" \
  -H 'Content-Type: application/json' \
  -H "X-LendLoop-Timestamp: $TS" \
  -H "X-LendLoop-Signature: v1=$SIG" \
  --data "$BODY"
