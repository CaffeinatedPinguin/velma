#!/usr/bin/env bash
# Manual deployment regression test: bash ops/app/verify-deploy.sh.
#
# It renders the real compose model, builds the real server image, starts the real PostgreSQL image
# with the init script, and checks the roles, the two passwords, the grants, the provisioned pg_trgm
# extension and the nonroot write to the attachment volume.
set -euo pipefail
cd "$(dirname "$0")/../.."

# Git Bash should translate only the host bind mount, never container paths.
export MSYS_NO_PATHCONV=1
host_path() {
    if command -v cygpath >/dev/null 2>&1; then
        cygpath -m "$1"
    else
        printf '%s\n' "$1"
    fi
}

fail() {
    printf 'FAIL: %s\n' "$*" >&2
    exit 1
}

command -v docker >/dev/null 2>&1 || fail "docker is required"

generate_password() {
    if command -v openssl >/dev/null 2>&1; then
        openssl rand -hex 24
    else
        od -An -N24 -tx1 /dev/urandom | tr -d ' \n'
    fi
}

# Passwords are generated at run time; no secret is stored in the repository.
app_user=velma_app_test
app_password=$(generate_password)
admin_password=$(generate_password)
[ -n "$app_password" ] || fail "could not generate an application password"
[ -n "$admin_password" ] || fail "could not generate an admin password"
while [ "$admin_password" = "$app_password" ]; do
    admin_password=$(generate_password)
done

config=$(VELMA_DB_ADMIN_PASSWORD="$admin_password" VELMA_DB_USER="$app_user" \
    VELMA_DB_PASSWORD="$app_password" docker compose -f ops/app/compose.yaml config)

grep -Eq '^ +POSTGRES_USER: postgres$' <<<"$config" \
    || fail "the database administrative role is not the standard postgres superuser"
grep -Eq '^ +POSTGRES_PASSWORD: '"$admin_password"'$' <<<"$config" \
    || fail "the admin bootstrap password is not the separate admin variable"
grep -Eq '^ +SPRING_DATASOURCE_USERNAME: '"$app_user"'$' <<<"$config" \
    || fail "the server does not connect as the application role"
grep -Eq '^ +SPRING_DATASOURCE_PASSWORD: '"$app_password"'$' <<<"$config" \
    || fail "the server does not use the application password"
grep -Eq '^ +VELMA_FILES_ROOT: /data/files$' <<<"$config" \
    || fail "VELMA_FILES_ROOT does not point at the attachment volume"
grep -Eq '^ +target: /data/files$' <<<"$config" \
    || fail "the attachment volume is not mounted at /data/files"
grep -Eq '10-app-role\.sh' <<<"$config" \
    || fail "the database init script is not mounted"
grep -Eq '/data/files' ops/app/Dockerfile \
    || fail "the image does not prepare the attachment volume directory"

# The application container must never see the admin password or its variable.
velma_block=$(awk '/^  velma:/{inside=1; next} /^  [a-z][a-z-]*:/{inside=0} inside' <<<"$config")
grep -Fq "$admin_password" <<<"$velma_block" \
    && fail "the admin password is exposed to the application container"
grep -Fq 'VELMA_DB_ADMIN_PASSWORD' <<<"$velma_block" \
    && fail "the admin password variable is exposed to the application container"

name="velma-deploy-verify-$$"
client="velma-deploy-client-$$"
network="velma-deploy-network-$$"
image="velma-deploy-image-$$"
volume="velma-deploy-files-$$"
uid_container="velma-deploy-uid-$$"
passwd_file=""
cleanup() {
    docker rm -f "$client" "$name" "$uid_container" >/dev/null 2>&1 || true
    docker network rm "$network" >/dev/null 2>&1 || true
    docker volume rm "$volume" >/dev/null 2>&1 || true
    docker rmi "$image" >/dev/null 2>&1 || true
    if [ -n "$passwd_file" ]; then
        rm -f "$passwd_file"
    fi
}
trap cleanup EXIT

# Test attachment writes with the actual application image and its runtime UID.
docker build -f ops/app/Dockerfile -t "$image" . >/dev/null
docker create --name "$uid_container" "$image" >/dev/null
passwd_file=$(mktemp)
docker cp "$uid_container:/etc/passwd" "$(host_path "$passwd_file")" >/dev/null \
    || fail "cannot read /etc/passwd from the server image"
image_user=$(docker image inspect -f '{{.Config.User}}' "$image")
image_user=${image_user%%:*}
[ -n "$image_user" ] || fail "the server image has no non-root user"
if printf '%s' "$image_user" | grep -Eq '^[0-9]+$'; then
    server_uid=$image_user
else
    server_uid=$(awk -F: -v user="$image_user" '$1 == user {print $3}' "$passwd_file")
fi
rm -f "$passwd_file"
passwd_file=""
docker rm -f "$uid_container" >/dev/null
[ -n "$server_uid" ] || fail "cannot read the server user's UID from the server image"
docker volume create "$volume" >/dev/null
docker run --rm -v "$volume:/data/files" --entrypoint java "$image" -version >/dev/null
docker run --rm --user "$server_uid:$server_uid" --entrypoint /bin/sh -v "$volume:/data/files" postgres:17-alpine \
    -c 'touch /data/files/.write-probe && rm /data/files/.write-probe' \
    || fail "the nonroot user cannot write to /data/files"

docker network create "$network" >/dev/null
docker run -d --name "$name" --network "$network" \
    -e POSTGRES_DB=velma \
    -e POSTGRES_USER=postgres \
    -e POSTGRES_PASSWORD="$admin_password" \
    -e VELMA_DB_USER="$app_user" \
    -e VELMA_DB_PASSWORD="$app_password" \
    -v "$(host_path "$PWD")/ops/app/postgres/init-app-role.sh:/docker-entrypoint-initdb.d/10-app-role.sh:ro" \
    postgres:17-alpine >/dev/null

for _ in $(seq 1 90); do
    docker logs "$name" 2>&1 | grep -q 'PostgreSQL init process complete' && break
    if [ "$(docker inspect -f '{{.State.Running}}' "$name" 2>/dev/null || true)" != true ]; then
        docker logs "$name" >&2 || true
        fail "PostgreSQL stopped during initialization"
    fi
    sleep 1
done
docker logs "$name" 2>&1 | grep -q 'PostgreSQL init process complete' \
    || fail "PostgreSQL did not finish the init script"

docker run -d --name "$client" --network "$network" postgres:17-alpine sleep 600 >/dev/null

for _ in $(seq 1 30); do
    docker exec "$name" pg_isready -U postgres -d velma >/dev/null 2>&1 && break
    sleep 1
done
docker exec "$name" pg_isready -U postgres -d velma >/dev/null 2>&1 \
    || fail "PostgreSQL did not accept connections after initialization"

admin_sql() {
    docker exec -i "$name" psql --no-password -v ON_ERROR_STOP=1 -U postgres -d velma -tAc "$1"
}

app_sql() {
    docker exec -i -e PGPASSWORD="$app_password" "$client" \
        psql --no-password -v ON_ERROR_STOP=1 -h "$name" -U "$app_user" -d velma -tAc "$1"
}

[ "$(admin_sql "SELECT rolsuper FROM pg_roles WHERE rolname = '$app_user'")" = f ] \
    || fail "the application role is a superuser"
[ "$(admin_sql "SELECT rolcreatedb FROM pg_roles WHERE rolname = '$app_user'")" = f ] \
    || fail "the application role can create databases"
[ "$(admin_sql "SELECT rolcreaterole FROM pg_roles WHERE rolname = '$app_user'")" = f ] \
    || fail "the application role can create roles"
[ "$(admin_sql "SELECT rolpassword IS NOT NULL FROM pg_authid WHERE rolname = 'postgres'")" = t ] \
    || fail "the administrative role has no password"
[ "$(admin_sql "SELECT rolpassword IS NOT NULL FROM pg_authid WHERE rolname = '$app_user'")" = t ] \
    || fail "the application role has no password"
[ "$(admin_sql "SELECT count(*) FROM pg_extension WHERE extname = 'pg_trgm'")" = 1 ] \
    || fail "the fresh database does not have the pg_trgm extension provisioned"
[ "$(admin_sql "SELECT has_database_privilege('$app_user', 'velma', 'CREATE')")" = f ] \
    || fail "the application role has database-wide CREATE"
[ "$(admin_sql "SELECT has_database_privilege('$app_user', 'velma', 'CONNECT')")" = t ] \
    || fail "the application role cannot connect to its database"
[ "$(admin_sql "SELECT has_schema_privilege('$app_user', 'public', 'USAGE')")" = t ] \
    || fail "the application role cannot use the public schema"
[ "$(admin_sql "SELECT has_schema_privilege('$app_user', 'public', 'CREATE')")" = t ] \
    || fail "the application role cannot create tables in the public schema"

# The two roles use two different secrets: each password only works for its own role.
if ! docker exec -i -e PGPASSWORD="$admin_password" "$client" \
    psql --no-password -v ON_ERROR_STOP=1 -h "$name" -U postgres -d velma -c 'SELECT 1' >/dev/null 2>&1; then
    fail "the admin password does not authenticate the admin role"
fi
if docker exec -i -e PGPASSWORD="$app_password" "$client" \
    psql --no-password -v ON_ERROR_STOP=1 -h "$name" -U postgres -d velma -c 'SELECT 1' >/dev/null 2>&1; then
    fail "the application password authenticates the admin role"
fi
if docker exec -i -e PGPASSWORD="$admin_password" "$client" \
    psql --no-password -v ON_ERROR_STOP=1 -h "$name" -U "$app_user" -d velma -c 'SELECT 1' >/dev/null 2>&1; then
    fail "the admin password authenticates the application role"
fi

app_sql "CREATE TABLE deploy_verify (id integer)" >/dev/null
app_sql "INSERT INTO deploy_verify VALUES (1)" >/dev/null
[ "$(app_sql "SELECT count(*) FROM deploy_verify")" = 1 ] \
    || fail "the application role cannot use the public schema"
app_sql "CREATE EXTENSION IF NOT EXISTS pg_trgm" >/dev/null \
    || fail "the application role cannot run the search migration extension statement"
app_sql "DROP TABLE deploy_verify" >/dev/null

if app_sql "CREATE DATABASE deploy_verify_denied" >/dev/null 2>&1; then
    fail "the application role created a database"
fi

printf 'OK: deployment contract verified\n'
