# AGENTS.md — velma

Personal app for notes, tags, tasks (lists, kanban, recurrence, reminders) and payments: a Java/Spring
Boot server and one React + Vite frontend, shipped as two Docker images (the server and an nginx edge
for the built frontend). One owner per account; one maintainer; written from scratch on the
architecture of the public `CaffeinatedPinguin/wakey`.

Domain: backend and frontend (the maintainer's generic rules live outside this repository; this file adds only local ones)

## Read when

| Task | Read |
|---|---|
| Any doc, spec or decision | `docs/index.md` |
| Product behaviour (notes, tags, tasks, payments) | `docs/specs/product-features.md` |
| Planning a stage or wave, deciding when a feature lands | `docs/specs/roadmap.md` |
| Stack, library, repository or deployment | `docs/decisions/0001-stack.md` |
| Server module, interface, background runner | `docs/decisions/0002-server-architecture.md` |
| Entity, repository, query, Liquibase changeset, time types | `docs/decisions/0003-persistence-jpa.md` |
| Endpoint, errors, paging, OpenAPI or frontend API client | `docs/decisions/0004-api-contract.md` |
| Login, sessions, access, security headers or audit | `docs/decisions/0005-auth-and-security.md` |
| Build checks, lint rules, writing or changing tests | `docs/decisions/0006-static-checks.md` |
| PostgreSQL-only feature | `docs/decisions/0007-postgresql-only.md` |
| Frontend layout, feature boundaries, i18n, mockups | `docs/decisions/0008-frontend.md` |
| Theme, colours, sizes, mobile layout | `docs/decisions/0009-theme.md` |
| Background job, reminder or notification channel | `docs/decisions/0010-background-and-notifications.md` |
| Uploads, downloads, attachments | `docs/decisions/0011-files.md` |

## Local rules

- Every new dependency, version or plugin needs the owner's approval first; the approved set is in ADR 0001.
- Keep modules separable: another module only through its root package, edges only from `MODULE_DEPENDENCIES` in `ArchitectureTest` (ADR 0002).
- A rule from an ADR that can be checked statically becomes an ArchUnit, Checkstyle or ESLint rule in the same pull request, not a review comment (ADR 0006).
- VERY IMPORTANT, security: use proven mechanisms (Spring Security, Spring, JDK, approved libraries) instead of own parsing, validation or crypto, and verify what they really do; if none fits, the owner decides (ADR 0005).
- Code exists only for a current requirement. Take a part of the reference project (`wakey`) only when this wave uses it; an unused class, export or private method fails the build.
- A security or configuration test checks the production configuration: it does not override the property it asserts and does not build its own mapper or security setup.
- A value an operator may want to change (limits, timeouts, retries) lives in `application.yml` or `frontend/src/shared/config`, never as a constant inside a module; every other number is a named constant.
- Names: root package and `groupId` `dev.velma`, configuration `velma.*` (`VELMA_*`), license AGPL-3.0-or-later (ADR 0001).
- PostgreSQL is the only database. Every PostgreSQL-only place carries a `postgres-only: ...` comment and a row in the ADR 0007 table in the same pull request; `PostgresOnlyRegistryTest` enforces the row.
- Every record belongs to one person; another person's record answers 404 (ADR 0005).
- A screen is built from its accepted mockup in `docs/specs/screens/`; with no mockup, the stage's mockup wave comes first (`docs/specs/roadmap.md`).
- Every screen works on mobile (< 768 px, 44 px touch targets); every UI text goes through i18n in Polish and English (ADR 0008, ADR 0009).
- Docs (ADR, specs) are in Polish; code, commits and pull requests in English.
- The repository is public: no file, commit, issue or pull request may contain the names of the owner's other projects, local paths, host names, logins, e-mails or personal data. Behaviour taken from the current version of the app is rewritten in own words.
- Pull requests come only from collaborators; settings and files follow the baseline of the public `CaffeinatedPinguin/templates` repository. Workflows avoid `pull_request_target`, `workflow_run` and `issue_comment`, and carry no secrets in pull requests.

## Development environment

- Run project runtimes in Docker through the root `Makefile`; see `ops/README.md` for commands.

## Verify

- `make docs` — checks the documentation links.
- `make run S=java A="verify"` (compiler, format, Checkstyle and ArchUnit rules plus all tests) and the frontend checks in `ops/README.md`. The rules they enforce are listed in `docs/decisions/0006-static-checks.md`.

## Never

- Add a dependency without the owner's approval.
- Merge without the owner's approval; `main` is reached only through a pull request with green `ci-required` (ruleset).
