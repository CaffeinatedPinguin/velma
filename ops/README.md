# Container development

The `justfile` has been removed (it was replaced by `Makefile`); the table below maps every former `just` recipe to its current `make` target:

| Former `just` command | Current `make` command |
|---|---|
| `just` / `just --list` | `make` / `make help` |
| `just run <java\|node> <args...>` | `make run S=<java\|node> A="<args...>"` |
| `just install` | `make install` |
| `just docs` | `make docs` |
| `just check` | `make check` |
| `just fast <BASE> [selector...]` | `make fast BASE=<BASE> T="<selector> ..."` |
| `just format <BASE>` | `make format BASE=<BASE>` |
| `just tooling` | `make tooling` |
| `just dev` | `make dev` |
| `just app-up` | `make app-up` |
| `just app-down` | `make app-down` |

Run from the repository root with Docker Compose installed:

```sh
make install
make check
make tooling
make run S=node A="format:check"
make run S=java A="verify"
```

`A` and `T` are split on whitespace (an argument containing a space is not supported), and the values of `S`, `A`, `T` and `BASE` are passed as data without being interpreted by the shell.

`make run S=<java|node> A="<args...>"` starts a single container through `ops/dev/entry.sh`, the only
entrypoint of both services. As root it fixes the ownership of the cache volumes and of the copy
directory, then drops to the host user; it reads the pnpm version from `frontend/package.json` and
puts a matching `pnpm` shim on `PATH`. `--sh <cmd...>` runs any command instead of the tool, and
`--service-ports` is published only for `make dev`.

By default the container works in the mounted checkout, so a command that writes files (a code
generator, `spotless:apply`, an OpenAPI update, `pnpm add`) changes them on the host. `make check` and
`make fast` set `DEV_COPY=1` instead: `run.sh` then feeds `git ls-files` (tracked plus untracked,
deleted files and submodule entries left out) to the entrypoint, which unpacks exactly those files
into `/work` and runs there. A check never writes the checkout. Results come back atomically and never
at the cost of the previous one: `server/target/surefire-reports` after every server run, and
`server/target/*.jar` or `frontend/dist` only when the command succeeded. The copy has its own
`node-modules-check` volume, so checks and a running dev server do not share `node_modules`.

`make check` prints the logs of both stacks and fails when either fails. Ctrl+C removes the named
containers.

## Fast checks

```sh
make fast BASE=<BASE> T="<selector> ..."
```

`BASE` is a commit; changes are `git diff` against it plus untracked files. An unknown `BASE` prints a
warning and plans the full checks (only untracked files are listed); `make format` rejects it. An
optional `T` holds the selectors separated by spaces; omit it when there are none. A selector is a
frontend test path (or a directory of tests) relative to the repository root, or a Java test class
name. The command prints the plan first, with one line per file or test class:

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

`DRY_RUN=1 make fast BASE=<BASE>` prints the plan only, without containers and without the documentation
check. The changed mode runs prettier on every changed frontend file, eslint on the code files, and
`vitest run src/test` plus the selected tests. Examples:

```sh
make fast BASE=main T="frontend/src/features/tasks/taskEditor.test.tsx"
make fast BASE=main T="frontend/src/features/tasks"
make fast BASE=main T="OpenApiContractTest"
```

## Formatting

```sh
make format BASE=<BASE>
```

Runs prettier `--write --ignore-unknown` on every changed frontend file (following
`.prettierignore`) and `spotless:apply` limited to the changed Java files (`-DspotlessFiles`), then
prints `git diff --stat`. It formats the mounted checkout, never the whole repository.

## Tooling tests

```sh
make tooling
```

`ops/dev/test.sh` needs only bash, git, GNU make and coreutils: syntax checks, shellcheck and
`docker compose config` when installed, `make help` when available, and behaviour tests of the
host scripts on a throwaway repository with a fake `docker`.

## Generated API contract and client

The normal checks (`make check`, `make fast`, `make run S=java A="verify"`) do not rewrite the OpenAPI
contract or the generated client; they only compare them with the committed files. Regenerate them
explicitly:

```sh
make run S=java A="-pl server test -Dtest=OpenApiContractTest -Dvelma.openapi.update=true"
make run S=node A="generate:api"
```

For Vite use `make dev`. Build the frontend and server first, then set `VELMA_DB_ADMIN_PASSWORD`, `VELMA_DB_USER` and `VELMA_DB_PASSWORD` and run `make app-up`.

The Java service mounts the Docker socket for Testcontainers. This grants access to the Docker daemon. Docker Desktop must be running; on Linux the container must be able to access the daemon socket. Dependencies and node_modules are stored in Docker volumes.

Run `make help` for the available targets. The targets use the host UID and GID on Linux and isolate volumes per checkout. On Windows, Git for Windows or an equivalent set of tools provides `make` and `bash`.
