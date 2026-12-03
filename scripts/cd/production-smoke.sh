#!/usr/bin/env bash
set -euo pipefail
: "${API_URL:?}" "${WEB_URL:?}"
mode=${1:-all}
[[ "$mode" = api || "$mode" = all ]]
# Curl verifies TLS by default. Never follow redirects to another origin here.
for attempt in $(seq 1 18); do
  if health=$(curl --fail --silent --max-time 12 "$API_URL/health") &&
     jq -e '.status == "ok" and .db == "up"' <<< "$health" >/dev/null &&
     products=$(curl --fail --silent --max-time 12 "$API_URL/products") &&
     jq -e 'type == "array" and length > 0 and all(.[]; has("id") and has("name"))' <<< "$products" >/dev/null; then
    # Fail if an unexpected origin can read the API or if intended CORS is wrong.
    headers=$(curl --fail --silent --max-time 12 -D - -o /dev/null -H "Origin: $WEB_URL" "$API_URL/products")
    actual=$(printf '%s\n' "$headers" | tr -d '\r' | awk -F ': ' 'tolower($1)=="access-control-allow-origin"{print $2}')
    test "$actual" = "$WEB_URL" || { echo 'Production CORS mismatch'; exit 1; }
    other=$(curl --fail --silent --max-time 12 -D - -o /dev/null -H 'Origin: https://untrusted.example' "$API_URL/products")
    ! printf '%s\n' "$other" | grep -qi '^access-control-allow-origin:' || { echo 'Unexpected CORS origin'; exit 1; }
    if [ "$mode" = api ]; then echo 'API HTTPS/health/catalog/CORS PASS'; exit 0; fi
    if curl --fail --silent --max-time 12 "$WEB_URL/menu" >/dev/null; then echo 'PRODUCTION HTTP SMOKE PASS'; exit 0; fi
  fi
  sleep 5
done
echo 'Production readiness failed; inspect logs and rollback guide.' >&2
exit 1
