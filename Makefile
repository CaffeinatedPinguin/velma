ifeq ($(OS),Windows_NT)
include ops/make/windows.mk
else
include ops/make/debian.mk
endif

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
.PHONY: default help run install docs check fast format tooling dev doctor build backend frontend up down logs status app-up app-down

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

fast: ## Check changes against BASE (default origin/main), with optional T selectors.
	@set -f; IFS=$$' \t\n'; bash ops/dev/fast.sh "$${BASE:-origin/main}" $$T

format: ## Format only the frontend and Java files changed since BASE.
	@test -n "$$BASE" || { echo 'make: BASE is required; usage: make format BASE=main' >&2; exit 2; }
	@bash ops/dev/format.sh "$$BASE"

tooling: ## Test the development tooling without Docker.
	@bash ops/dev/test.sh

dev: ## Start the frontend development server.
	@bash ops/dev/run.sh node dev --host 0.0.0.0

doctor: ## Check Docker and validate both Compose configurations without printing secrets.
	@docker version --format '{{.Server.Version}}'
	@docker compose version
	@docker compose -f ops/dev/compose.yaml config -q
	@cd ops/app && docker compose config -q

# Compose validates runtime variables even for build. Scope placeholders to build only.
build backend frontend: export VELMA_DB_USER := unused
build backend frontend: export VELMA_DB_PASSWORD := unused
build backend frontend: export VELMA_DB_ADMIN_PASSWORD := unused

backend: ## Build the API image.
	cd ops/app && docker compose build velma

frontend: ## Build the nginx image with the frontend.
	cd ops/app && docker compose build nginx

build: ## Build both images without starting services.
	cd ops/app && docker compose build

up: ## Build both images and wait for nginx to reach the API.
	cd ops/app && docker compose up -d --build --wait --wait-timeout 120

down: ## Stop the stack and keep the data volumes.
	cd ops/app && docker compose down

status: ## Show containers, published ports and health.
	@cd ops/app && docker compose ps -a

logs: ## Follow recent application logs.
	@cd ops/app && docker compose logs --tail 100 -f

app-up: up ## Alias for up.

app-down: down ## Alias for down.
