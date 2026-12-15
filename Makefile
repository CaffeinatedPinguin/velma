ifeq ($(OS),Windows_NT)
include ops/make/windows.mk
else
include ops/make/debian.mk
endif

.SHELLFLAGS := -eu -o pipefail -c

# Export literal arguments so neither Make nor the shell evaluates their contents.
override S := $(value S)
override A := $(value A)
override T := $(value T)
override BASE := $(value BASE)
export S A T BASE

.PHONY: help up down logs build dev check fast format run

help: ## Show available commands.
	@awk 'BEGIN { FS = ":.*## " } /^[a-z]+:.*## / { printf "  %-8s %s\n", $$1, $$2 }' Makefile

up: ## Build and start the app, then wait for the API.
	cd ops/app && docker compose up -d --build --wait --wait-timeout 120

down: ## Stop the app and keep its data.
	cd ops/app && docker compose down

logs: ## Follow application logs.
	@cd ops/app && docker compose logs --tail 100 -f

# Compose validates runtime credentials even when only building images.
build: export VELMA_DB_USER := unused
build: export VELMA_DB_PASSWORD := unused
build: export VELMA_DB_ADMIN_PASSWORD := unused
build: ## Build both images or select S=backend or S=frontend.
	@case "$$S" in \
	  '') set -- ;; \
	  backend) set -- velma ;; \
	  frontend) set -- nginx ;; \
	  *) echo 'Use S=backend or S=frontend' >&2; exit 2 ;; \
	esac; \
	cd ops/app && docker compose build "$$@"

dev: ## Install dependencies and start Vite on port 5173.
	@bash ops/dev/run.sh node install --frozen-lockfile
	@bash ops/dev/run.sh node dev --host 0.0.0.0

check: ## Check docs, tooling, frontend and backend.
	@bash scripts/ci.sh
	@bash ops/dev/test.sh
	@bash ops/dev/check.sh

fast: ## Check changes against BASE (default origin/main), with optional T selectors.
	@set -f; IFS=$$' \t\n'; bash ops/dev/fast.sh "$${BASE:-origin/main}" $$T

format: ## Format only the frontend and Java files changed since BASE.
	@test -n "$$BASE" || { echo 'make: BASE is required; usage: make format BASE=main' >&2; exit 2; }
	@bash ops/dev/format.sh "$$BASE"

run: ## Run Maven or pnpm with S=java|node A="args".
	@case "$$S" in java|node) ;; *) echo 'make: S is required and must be java or node' >&2; exit 2 ;; esac
	@set -f; IFS=$$' \t\n'; bash ops/dev/run.sh "$$S" $$A
