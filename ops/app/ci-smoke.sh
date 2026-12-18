#!/usr/bin/env bash
set -euo pipefail

# Start the edge before the server exists
(
  # --no-deps skips the velma service from depends_on: the edge must start even when its
  # upstream name does not resolve yet (dynamic upstream with the Docker resolver).
  docker compose up -d --no-build --no-deps postgres nginx
  container=$(docker compose ps -q nginx)
  [[ -n "$container" ]]
  [[ "$(docker inspect -f '{{.State.Running}}' "$container")" == "true" ]]
)

# Start the built images and check the published endpoint
(
  docker compose up -d --no-build --wait --wait-timeout 120
  curl -fsS http://localhost:8080/healthz >/dev/null
)

# Check the SPA, static assets and the API 404 through nginx
(
  index=$(curl -fsS http://localhost:8080/)
  route=$(curl -fsS http://localhost:8080/notes/x)
  [[ "$index" == "$route" ]]
  [[ "$index" == *'<div id="root"'* ]]
  asset=$(grep -oE '/assets/[^"]+' <<<"$index" | head -n 1)
  [[ -n "$asset" ]]
  [[ "$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:8080$asset")" == "200" ]]
  [[ "$(curl -s -o /dev/null -w '%{http_code}' http://localhost:8080/assets/missing-file.js)" == "404" ]]
  [[ "$(curl -s -o /dev/null -w '%{http_code}' http://localhost:8080/api/nothing)" == "404" ]]
)

# Check the security headers and the cache
(
  index_headers=$(curl -sSI http://localhost:8080/)
  asset=$(curl -fsS http://localhost:8080/ | grep -oE '/assets/[^"]+' | head -n 1)
  asset_headers=$(curl -sSI "http://localhost:8080$asset")
  missing_headers=$(curl -sSI http://localhost:8080/assets/missing-file.js)
  api_headers=$(curl -sSI http://localhost:8080/api/nothing)
  # The edge writes the static headers and the server writes the same set itself. Compare
  # their complete values, so a change on one side cannot silently drift from the other.
  for header in \
    content-security-policy \
    referrer-policy \
    permissions-policy \
    x-content-type-options \
    x-frame-options \
    x-xss-protection; do
    index_value=$(grep -i "^${header}:" <<<"$index_headers" | sed 's/^[^:]*: *//')
    asset_value=$(grep -i "^${header}:" <<<"$asset_headers" | sed 's/^[^:]*: *//')
    missing_value=$(grep -i "^${header}:" <<<"$missing_headers" | sed 's/^[^:]*: *//')
    api_value=$(grep -i "^${header}:" <<<"$api_headers" | sed 's/^[^:]*: *//')
    [[ -n "$index_value" ]]
    [[ "$index_value" == "$asset_value" ]]
    [[ "$index_value" == "$missing_value" ]]
    [[ "$index_value" == "$api_value" ]]
  done
  grep -qi '^cache-control: no-cache' <<<"$index_headers"
  grep -qi '^cache-control: .*immutable' <<<"$asset_headers"
  ! grep -qi '^cache-control: .*immutable' <<<"$missing_headers"
  [[ "$(grep -ci '^x-frame-options:' <<<"$api_headers")" == "1" ]]
  [[ "$(grep -ci '^content-security-policy:' <<<"$api_headers")" == "1" ]]
)

# Check the edge errors and the recreated server
(
  # 21m is 22,020,096 bytes; this body is larger, so nginx rejects it before the server.
  head -c 23000000 /dev/zero > /tmp/oversized
  status=$(curl -s -D /tmp/edge-413.headers -o /tmp/edge-413.json -w '%{http_code}' \
    --data-binary @/tmp/oversized -H 'Content-Type: application/octet-stream' \
    http://localhost:8080/api/v1/files)
  [[ "$status" == "413" ]]
  grep -qi '^content-type: application/problem+json' /tmp/edge-413.headers
  grep -qi '^content-security-policy: default-src' /tmp/edge-413.headers
  grep -qi '^x-frame-options: DENY' /tmp/edge-413.headers
  grep -q '"code":"payload_too_large"' /tmp/edge-413.json

  # A stopped server answers through the edge with the same headers and error shape: 502 when
  # its old address refuses the connection, 504 when nothing answers there at all.
  docker compose stop velma
  status=$(curl -s -D /tmp/edge-502.headers -o /tmp/edge-502.json -w '%{http_code}' http://localhost:8080/healthz)
  [[ "$status" == "502" || "$status" == "504" ]]
  grep -qi '^content-type: application/problem+json' /tmp/edge-502.headers
  grep -qi '^content-security-policy: default-src' /tmp/edge-502.headers
  grep -q '"code":"internal_error"' /tmp/edge-502.json

  # A recreated container may get a new address; the edge must re-resolve it.
  docker compose up -d --force-recreate --no-deps velma
  for _ in $(seq 1 90); do
    if curl -fsS http://localhost:8080/healthz >/dev/null; then
      echo "velma is healthy after recreate"
      exit 0
    fi
    sleep 1
  done
  echo "::error::velma did not become healthy after recreate within 90s"
  exit 1
)

# Verify the container user is not root
(
  for service in velma nginx; do
    container=$(docker compose ps -q "$service")
    user=$(docker inspect -f '{{.Config.User}}' "$container")
    echo "$service container user: '${user}'"
    [[ -n "$user" && "$user" != "root" && "$user" != "0" ]]
  done
)
