#!/usr/bin/env bash
set -euo pipefail
{
  echo "VELMA_DB_USER=velma"
  echo "VELMA_DB_PASSWORD=$(openssl rand -hex 16)"
  echo "VELMA_DB_ADMIN_PASSWORD=$(openssl rand -hex 16)"
} >> "$GITHUB_ENV"
