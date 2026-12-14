#!/bin/sh
# Run a stack in a fresh copy inside the container and copy only ignored results back.
# Usage: in-container.sh <node|java> <none|dist|server> <command...>
# Node keeps the copy on the fixed /work path so compose can mount the warm
# node_modules volume at /work/frontend/node_modules; the other stacks use a
# private temporary directory. The copy never goes back to the host sources.
set -eu

if [ "$#" -lt 3 ]; then
  echo "usage: in-container.sh <node|java> <none|dist|server> <command...>" >&2
  exit 2
fi
stack=$1
results=$2
shift 2
case "$stack" in
  node | java) ;;
  *)
    echo "in-container.sh: unknown stack $stack" >&2
    exit 2
    ;;
esac

# The node container starts as root: make the copy root and the cache volumes
# writable, then run the actual work as the container user.
if [ "$stack" = node ] && [ "$(id -u)" = 0 ] && [ "${DEV_UID:-0}" != 0 ]; then
  mkdir -p /work
  chown "$DEV_UID:$DEV_GID" /work
  if [ -d /work/frontend ]; then
    chown "$DEV_UID:$DEV_GID" /work/frontend
  fi
  for path in /pnpm-store /npm-cache /work/frontend/node_modules; do
    [ -e "$path" ] || continue
    if [ "$(stat -c %u "$path")" != "$DEV_UID" ]; then
      chown -R "$DEV_UID:$DEV_GID" "$path" || exit 1
    fi
  done
  if ! command -v setpriv >/dev/null 2>&1; then
    echo "in-container.sh: setpriv is missing" >&2
    exit 1
  fi
  exec setpriv --reuid="$DEV_UID" --regid="$DEV_GID" --clear-groups sh "$0" "$stack" "$results" "$@"
fi

temporary=0
if [ "$stack" = node ]; then
  work=/work
  mkdir -p "$work"
else
  work=$(mktemp -d /tmp/velma-copy.XXXXXX) || exit 1
  temporary=1
fi
archive=$(mktemp /tmp/velma-copy.XXXXXX) || exit 1
dist_tmp=""
cleanup() {
  rm -f "$archive"
  [ -z "$dist_tmp" ] || rm -rf "$dist_tmp"
  [ "$temporary" = 0 ] || rm -rf "$work"
}
trap cleanup EXIT HUP INT TERM

tar --exclude=node_modules --exclude=dist --exclude=target --exclude=./.git --exclude=./_wt \
  -cf "$archive" -C /workspace .
tar -xf "$archive" -C "$work"
rm -f "$archive"

if [ "$stack" = node ]; then
  directory="$work/frontend"
else
  directory="$work"
fi

rc=0
(cd "$directory" && "$@") || rc=$?

copy_results() {
  if [ "$stack" = java ]; then
    mkdir -p /workspace/server/target || return 1
    for jar in "$work"/server/target/*.jar; do
      [ -f "$jar" ] || continue
      target="/workspace/server/target/${jar##*/}"
      temporary="$target.new.$$"
      if ! cp "$jar" "$temporary"; then
        rm -f "$temporary"
        return 1
      fi
      if ! mv "$temporary" "$target"; then
        rm -f "$temporary"
        return 1
      fi
    done
    if [ -d "$work/server/target/surefire-reports" ]; then
      rm -rf /workspace/server/target/surefire-reports || return 1
      cp -R "$work/server/target/surefire-reports" /workspace/server/target/ || return 1
    fi
  fi
  # Replace dist only when the new build finished, and never leave a partial directory.
  if [ "$results" = dist ] && [ "$rc" -eq 0 ] && [ -d "$work/frontend/dist" ]; then
    target=/workspace/frontend/dist
    dist_tmp=/workspace/frontend/dist.new.$$
    rm -rf "$dist_tmp" || return 1
    if ! cp -R "$work/frontend/dist" "$dist_tmp"; then
      rm -rf "$dist_tmp"
      dist_tmp=""
      return 1
    fi
    if ! rm -rf "$target"; then
      rm -rf "$dist_tmp"
      dist_tmp=""
      return 1
    fi
    if ! mv "$dist_tmp" "$target"; then
      rm -rf "$dist_tmp"
      dist_tmp=""
      return 1
    fi
    dist_tmp=""
  fi
  return 0
}

if ! copy_results; then
  [ "$rc" -eq 0 ] && rc=1
fi
exit "$rc"
