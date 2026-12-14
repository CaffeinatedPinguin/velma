# Container development

Run from the repository root with Docker Compose installed:

```sh
just install
just check
just tooling
just run node format:check
just run java verify
```

`just run <java|node> <args...>` starts a single container through `ops/dev/entry.sh`, the only
entrypoint of both services. As root it fixes the ownership of the cache volumes and of the copy
directory, then drops to the host user; it reads the pnpm version from `frontend/package.json` and
puts a matching `pnpm` shim on `PATH`. `--sh <cmd...>` runs any command instead of the tool, and
`--service-ports` is published only for `just dev`.

By default the container works in the mounted checkout, so a command that writes files (a code
generator, `spotless:apply`, an OpenAPI update, `pnpm add`) changes them on the host. `just check` and
`just fast` set `DEV_COPY=1` instead: `run.sh` then feeds `git ls-files` (tracked plus untracked,
deleted files and submodule entries left out) to the entrypoint, which unpacks exactly those files
into `/work` and runs there. A check never writes the checkout. Results come back atomically and never
at the cost of the previous one: `server/target/surefire-reports` after every server run, and
`server/target/*.jar` or `frontend/dist` only when the command succeeded. The copy has its own
`node-modules-check` volume, so checks and a running dev server do not share `node_modules`.

`just check` prints the logs of both stacks and fails when either fails. Ctrl+C removes the named
containers.

## Fast checks

```sh
just fast <BASE> [selector...]
```

`BASE` is a commit; changes are `git diff` against it plus untracked files. An unknown `BASE` prints a
warning and plans the full checks (only untracked files are listed); `just format` rejects it. A
selector is a frontend test path (or a directory of tests) relative to the repository root, or a Java
test class name. The command prints the plan first, with one line per file or test class:

```text
frontend: full|changed|skip
prettier: <file relative to frontend/>
eslint: <file relative to frontend/>
vitest: src/test
vitest: <file relative to frontend/>
server: full|targeted|skip
java-test: <required class>
not-checked: <path>
```

Every targeted server run includes all classes tagged `@Tag("guard")`; a changed test class selects
the targeted mode only when it is a concrete `*Test.java` outside `testsupport/`. Changes in
`ops/app/**` and `.github/**` are reported as `not-checked`. Values of `DRY_RUN` other than `1` do not
change the run.

`DRY_RUN=1 just fast <BASE>` prints the plan only, without containers and without the documentation
check. The changed mode runs prettier on every changed frontend file, eslint on the code files, and
`vitest run src/test` plus the selected tests. Examples:

```sh
just fast main frontend/src/features/tasks/taskEditor.test.tsx
just fast main frontend/src/features/tasks
just fast main OpenApiContractTest
```

## Formatting

```sh
just format <BASE>
```

Runs prettier `--write --ignore-unknown` on every changed frontend file (following
`.prettierignore`) and `spotless:apply` limited to the changed Java files (`-DspotlessFiles`), then
prints `git diff --stat`. It formats the mounted checkout, never the whole repository.

## Tooling tests

```sh
just tooling
```

`ops/dev/test.sh` needs only bash, git and coreutils: syntax checks, shellcheck and
`docker compose config` when installed, `just --list` when available, and behaviour tests of the
host scripts on a throwaway repository with a fake `docker`.

## Generated API contract and client

The normal checks (`just check`, `just fast`, `just run java verify`) do not rewrite the OpenAPI
contract or the generated client; they only compare them with the committed files. Regenerate them
explicitly:

```sh
just run java -pl server test -Dtest=OpenApiContractTest -Dvelma.openapi.update=true
just run node generate:api
```

For Vite use `just dev`. Build the frontend and server first, then set `VELMA_DB_ADMIN_PASSWORD`, `VELMA_DB_USER` and `VELMA_DB_PASSWORD` and run `just app-up`.

The Java service mounts the Docker socket for Testcontainers. This grants access to the Docker daemon. Docker Desktop must be running; on Linux the container must be able to access the daemon socket. Dependencies and node_modules are stored in Docker volumes.

Run `just --list` for the available recipes. The recipes use the host UID and GID on Linux and isolate volumes per checkout. On Windows the justfile uses Git Bash at `C:/Program Files/Git/bin/bash.exe`; use `just --shell <path-to-bash>` if it is installed elsewhere.
