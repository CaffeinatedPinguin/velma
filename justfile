set shell := ["bash", "-eu", "-o", "pipefail", "-c"]
set windows-shell := ["C:/Program Files/Git/bin/bash.exe", "-eu", "-o", "pipefail", "-c"]
set positional-arguments

default:
    @just --list

# Run Maven or pnpm inside the development container.
run service *args:
    @bash ops/dev/run.sh "$@"

# Install frontend dependencies from the lockfile.
install:
    @just run node install --frozen-lockfile

# Check documentation links.
docs:
    @bash scripts/ci.sh

# Run documentation, frontend and backend checks in two containers.
check:
    @just docs
    @bash ops/dev/check.sh

# Run only the checks a change needs; selectors are frontend test paths or Java test classes.
fast base *tests:
    @bash ops/dev/fast.sh "$@"

# Format only the frontend and Java files changed since BASE.
format base:
    @bash ops/dev/format.sh "$@"

# Test the development tooling without Docker.
tooling:
    @bash ops/dev/test.sh

# Start the frontend development server.
dev:
    @just run node dev --host 0.0.0.0

# Start or stop the application stack, including the local compose.override.yaml when present.
app-up:
    cd ops/app && docker compose up -d --build

app-down:
    cd ops/app && docker compose down
