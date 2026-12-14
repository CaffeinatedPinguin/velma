#!/usr/bin/env bash
# Full verification: frontend and server run concurrently, each in a fresh container copy.
set -uo pipefail

root=$(git rev-parse --show-toplevel 2>/dev/null) || root=$(pwd -P)
cd "$root" || exit 1
# shellcheck source=ops/dev/parallel.sh
. ops/dev/parallel.sh

rm -rf server/target/surefire-reports

parallel_setup
parallel_start node bash ops/dev/stack.sh node dist sh /workspace/ops/dev/frontend-check.sh full
parallel_start java bash ops/dev/stack.sh java server ./mvnw verify
parallel_wait
status=$?
parallel_cleanup
exit "$status"
