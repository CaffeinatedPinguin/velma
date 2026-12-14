#!/usr/bin/env bash
# Run one stack against a fresh copy inside its container.
# Usage: stack.sh <node|java> <none|dist|server> <command...>
set -euo pipefail

if [ "$#" -lt 3 ]; then
  echo "usage: stack.sh <node|java> <none|dist|server> <command...>" >&2
  exit 2
fi
stack=$1
results=$2
shift 2
case "$stack" in
  node | java) ;;
  *)
    echo "stack.sh: unknown stack $stack" >&2
    exit 2
    ;;
esac
if [ "$stack" = java ]; then
  export CI=true
else
  # The node container repairs the copy and cache ownership as root, then runs as the user.
  export VELMA_AS_ROOT=1
fi
export VELMA_NO_TTY=1

exec bash ops/dev/run.sh "$stack" --sh sh /workspace/ops/dev/in-container.sh "$stack" "$results" "$@"
