#!/usr/bin/env bash
set -euo pipefail
: "${RENDER_API_KEY:?}" "${RENDER_SERVICE_ID:?}" "${TARGET_SHA:?}"
base="https://api.render.com/v1/services/$RENDER_SERVICE_ID"
# POST once: retrying after an ambiguous response can create another deploy.
response=$(curl --fail --silent --show-error --max-time 30 -X POST "$base/deploys" \
  -H "Authorization: Bearer $RENDER_API_KEY" -H 'Content-Type: application/json' \
  --data "$(jq -nc --arg sha "$TARGET_SHA" '{commitId:$sha}')")
id=$(jq -er '.id' <<< "$response")
[[ "$id" =~ ^dep-[a-zA-Z0-9]+$ ]]
echo "Render deploy ID: $id"
for attempt in $(seq 1 90); do
  response=$(curl --fail --silent --show-error --max-time 15 "$base/deploys/$id" -H "Authorization: Bearer $RENDER_API_KEY")
  status=$(jq -er '.status' <<< "$response")
  echo "Render status: $status"
  case "$status" in
    live)
      test "$(jq -er '.commit.id' <<< "$response")" = "$TARGET_SHA"
      echo "RENDER DEPLOY PASS: $TARGET_SHA"; exit 0 ;;
    *failed*|*cancel*|deactivated) echo 'Render deploy unsuccessful'; exit 1 ;;
  esac
  sleep 10
done
echo 'Render deployment did not become live in time; inspect dashboard before retry.' >&2
exit 1
