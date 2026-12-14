SHELL := bash
.SHELLFLAGS := -eu -o pipefail -c

# Values supplied by the caller reach the shell through the environment, never through make
# expansion, so shell metacharacters in them are data rather than syntax.
S ?=
A ?=
T ?=
BASE ?=
# Capture raw text as simple variables so a `$` in a value is never expanded by make on export.
override S := $(value S)
override A := $(value A)
override T := $(value T)
override BASE := $(value BASE)
export S A T BASE

.DEFAULT_GOAL := default
.PHONY: default help run install docs check fast format tooling dev app-up app-down

default: help ## List available targets (default).

help: ## List available targets with descriptions.
	@awk 'BEGIN { FS = ":.*## " } /^[a-zA-Z0-9_-]+:.*## / { printf "  %-10s %s\n", $$1, $$2 }' $(MAKEFILE_LIST)

run: ## Run Maven or pnpm inside the development container (S=java|node A="args").
	@case "$$S" in java|node) ;; *) echo 'make: S is required and must be java or node; usage: make run S=java A="verify"' >&2; exit 2 ;; esac
	@set -f; IFS=$$' \t\n'; bash ops/dev/run.sh "$$S" $$A

install: ## Install frontend dependencies from the lockfile.
	@bash ops/dev/run.sh node install --frozen-lockfile

docs: ## Check documentation links.
	@bash scripts/ci.sh

check: docs ## Run documentation, frontend and backend checks in two containers.
	@bash ops/dev/check.sh

fast: ## Run only the checks a change needs (BASE=<rev> T="selector...").
	@test -n "$$BASE" || { echo 'make: BASE is required; usage: make fast BASE=main T="selector..."' >&2; exit 2; }
	@set -f; IFS=$$' \t\n'; bash ops/dev/fast.sh "$$BASE" $$T

format: ## Format only the frontend and Java files changed since BASE.
	@test -n "$$BASE" || { echo 'make: BASE is required; usage: make format BASE=main' >&2; exit 2; }
	@bash ops/dev/format.sh "$$BASE"

tooling: ## Test the development tooling without Docker.
	@bash ops/dev/test.sh

dev: ## Start the frontend development server.
	@bash ops/dev/run.sh node dev --host 0.0.0.0

app-up: ## Start the application stack, including compose.override.yaml when present.
	cd ops/app && docker compose up -d --build

app-down: ## Stop the application stack.
	cd ops/app && docker compose down
