#!/bin/sh
# One-time upgrade for PostgreSQL volumes created by an older init script.
#
# PostgreSQL skips /docker-entrypoint-initdb.d when the data directory is not empty, so an existing
# volume never gets the new init script. Before starting a server with migration 0031, run this
# script once as the database owner: it installs pg_trgm and removes the old database-wide CREATE
# grant from the application role. The role keeps CONNECT on the database and USAGE, CREATE on
# schema public, which Liquibase needs; its password and the data are untouched. The script is
# idempotent.
#
# From the repository root, with the postgres container running:
#   docker compose -f ops/app/compose.yaml exec -T postgres \
#       sh -s < ops/app/postgres/upgrade-existing-install.sh

: "${POSTGRES_DB:?upgrade-existing-install: POSTGRES_DB must be set}"
: "${POSTGRES_USER:?upgrade-existing-install: POSTGRES_USER must be set}"
: "${VELMA_DB_USER:?upgrade-existing-install: VELMA_DB_USER must be set}"

if [ "$VELMA_DB_USER" = "$POSTGRES_USER" ]; then
    echo "upgrade-existing-install: VELMA_DB_USER must differ from POSTGRES_USER" >&2
    exit 1
fi

# Both names stay out of the process arguments: psql reads them from the environment.
PGHOST= PGHOSTADDR= psql --no-password -v ON_ERROR_STOP=1 \
    --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
\getenv app_user VELMA_DB_USER
\getenv database POSTGRES_DB

-- postgres-only: PostgreSQL roles, grants and trusted extension provisioning; another database
-- needs its own bootstrap and privilege model.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

SELECT format('REVOKE CREATE ON DATABASE %I FROM %I', :'database', :'app_user')
\gexec

SELECT format('GRANT CONNECT ON DATABASE %I TO %I', :'database', :'app_user')
\gexec

SELECT format('GRANT USAGE, CREATE ON SCHEMA public TO %I', :'app_user')
\gexec
SQL
