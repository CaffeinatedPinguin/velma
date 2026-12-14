#!/usr/bin/env bash
# Run a command in the development container, repairing volume ownership only when needed.
# Usage: run.sh <java|node> <args...>
#        run.sh <java|node> --sh <command> [args...]
set -uo pipefail

usage() {
  echo "usage: run.sh <java|node> <args...>" >&2
  exit 2
}

[ "$#" -ge 1 ] || usage
service=$1
shift
case "$service" in
  java) targets="/cache" ;;
  node) targets="/pnpm-store /npm-cache /workspace/frontend/node_modules /work/frontend/node_modules" ;;
  *) usage ;;
esac

shell_command=0
if [ "${1:-}" = --sh ]; then
  shell_command=1
  shift
fi

export MSYS_NO_PATHCONV=1
root=$(pwd -P)
project="velma-$(printf %s "$root" | cksum | cut -d' ' -f1)"

DEV_UID=0
DEV_GID=0
DEV_DOCKER_GID=0
if [ "$(uname -s)" = Linux ]; then
  DEV_UID=$(id -u)
  DEV_GID=$(id -g)
  if [ -S /var/run/docker.sock ]; then
    DEV_DOCKER_GID=$(stat -c '%g' /var/run/docker.sock)
  fi
fi
export DEV_UID DEV_GID DEV_DOCKER_GID

ports=""
if [ "$service" = node ] && [ "$shell_command" = 0 ] && [ "${1:-}" = dev ]; then
  ports="--service-ports"
fi
env_args=()
if [ -n "${CI+x}" ]; then
  env_args=(-e "CI=$CI")
fi
name_args=()
chown_name_args=()
tty_args=()
if [ -n "${VELMA_CONTAINER_NAME:-}" ]; then
  name_args=(--name "$VELMA_CONTAINER_NAME")
  chown_name_args=(--name "$VELMA_CONTAINER_NAME-chown")
fi
if [ -n "${VELMA_NO_TTY:-}" ]; then
  tty_args=(-T)
fi
root_mode=0
user_args=()
if [ -n "${VELMA_AS_ROOT:-}" ]; then
  # The stack script repairs ownership inside the container and drops to the
  # service user itself, so no separate warm-up container is needed here.
  root_mode=1
  user_args=(--user 0:0)
  env_args+=(-e "DEV_UID=$DEV_UID" -e "DEV_GID=$DEV_GID")
fi

if [ "$shell_command" = 0 ]; then
  # The entrypoint from compose stays in charge; read it instead of duplicating it here.
  entry=$(sed -n "/^  $service:/,/^  [a-z]/p" ops/dev/compose.yaml |
    sed -n 's/^ *entrypoint: *\[\(.*\)\] *$/\1/p' |
    sed -n '1{s/"//g; s/,/ /g; p;}')
  if [ -z "$entry" ]; then
    echo "run.sh: no entrypoint for service $service in ops/dev/compose.yaml" >&2
    exit 1
  fi
else
  entry=""
fi

compose() {
  docker compose -p "$project" -f ops/dev/compose.yaml "$@"
}

# One container: check the volumes as the target user, then run the tool untouched.
run_service() {
  compose run --rm ${name_args[@]+"${name_args[@]}"} ${tty_args[@]+"${tty_args[@]}"} ${user_args[@]+"${user_args[@]}"} ${ports:+"$ports"} ${env_args[@]+"${env_args[@]}"} --entrypoint sh "$service" -c '
    if [ "'"$root_mode"'" = 1 ]; then
      exec '"$entry"' "$@"
    fi
    blocked=0
    for path in '"$targets"'; do
      if [ -e "$path" ]; then
        if [ ! -w "$path" ] || [ "$(stat -c "%u:%g" "$path")" != "'"$DEV_UID:$DEV_GID"'" ]; then
          blocked=1
        fi
      fi
    done
    if [ "$blocked" = 1 ]; then
      exit 75
    fi
    exec '"$entry"' "$@"
  ' sh "$@"
}

run_service "$@"
rc=$?
if [ "$rc" -eq 75 ] && [ "$root_mode" = 0 ]; then
  # Only the cache volumes, never the host source tree.
  compose run --rm ${chown_name_args[@]+"${chown_name_args[@]}"} ${tty_args[@]+"${tty_args[@]}"} --no-deps --user 0:0 --entrypoint sh "$service" \
    -c "chown -R $DEV_UID:$DEV_GID $targets" || exit 1
  run_service "$@"
  rc=$?
fi
exit "$rc"
