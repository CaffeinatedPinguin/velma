#!/bin/sh
# Creates the application role with the privileges the server needs and nothing else.
#
# The official PostgreSQL image makes POSTGRES_USER a superuser and would run the server with it.
# This script runs once, on an empty data directory, as that superuser (the entrypoint sources it).
# It gives the application only its database and the public schema, which Liquibase needs for
# migrations; the administrative role keeps the separate bootstrap password from the image.
#
# The script is sourced by the entrypoint, so it must not change global shell options and must not
# rename existing variables.

: "${POSTGRES_DB:?init-app-role: POSTGRES_DB must be set}"
: "${POSTGRES_USER:?init-app-role: POSTGRES_USER must be set}"
: "${VELMA_DB_USER:?init-app-role: VELMA_DB_USER must be set}"
: "${VELMA_DB_PASSWORD:?init-app-role: VELMA_DB_PASSWORD must be set}"

if [ "$VELMA_DB_USER" = "$POSTGRES_USER" ]; then
    echo "init-app-role: VELMA_DB_USER must differ from POSTGRES_USER" >&2
    exit 1
fi

# Keep the password out of the process arguments: psql reads both values from the environment.
PGHOST= PGHOSTADDR= psql --no-password -v ON_ERROR_STOP=1 \
    --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
\getenv app_user VELMA_DB_USER
\getenv app_password VELMA_DB_PASSWORD
\getenv database POSTGRES_DB

-- postgres-only: PostgreSQL roles and grants; another database needs its own bootstrap and
-- privilege model.
SELECT format(
           'CREATE ROLE %I LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS',
           :'app_user', :'app_password')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'app_user')
\gexec

SELECT format('GRANT CONNECT, CREATE ON DATABASE %I TO %I', :'database', :'app_user')
\gexec

-- Only the application role may connect; the superuser bypasses this check.
SELECT format('REVOKE CONNECT ON DATABASE %I FROM PUBLIC', :'database')
\gexec

-- Liquibase runs as the application role, so it must be able to create its tables in public and
-- install trusted extensions such as pg_trgm through the migration.
SELECT format('GRANT USAGE, CREATE ON SCHEMA public TO %I', :'app_user')
\gexec
SQL
