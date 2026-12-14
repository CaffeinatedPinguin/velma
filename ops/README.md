# Container development

Run from the repository root with Docker Compose installed:

```sh
just install
just check
just run node format:check
just run java verify
```

`just run <java|node> <args...>` starts a single container. The cache volumes are checked as the
container user; only when they are not writable by it (or owned by another user) a short root
container repairs their ownership, never the host sources. `--service-ports` is published only for
`just dev`.

`just check` and `just fast` copy the repository into a fresh directory inside each container
(without `node_modules`, `dist`, `target` and `.git`), run the tools there, and copy back only
ignored results: `server/target/surefire-reports`, `server/target/*.jar` and, after a full frontend
run, `frontend/dist`. The jar and `dist` replace the old ones only when the copy produced a new
build; a run never deletes them first. Every run and every parallel stack has its own copy.

## Fast checks

```sh
just fast <BASE> [selector...]
```

`BASE` is a commit or ref; changes are `git diff` against it plus untracked files. A selector is a
frontend test path (or a directory of tests) relative to the repository root, or a Java test class
name. The command prints the plan first, with one line per file or test class:

```text
frontend: full|changed|skip
prettier: <file relative to frontend/>
eslint: <file relative to frontend/>
vitest: <file relative to frontend/>
server: full|targeted|skip
java-test: <required class>
```

`DRY_RUN=1 just fast <BASE>` prints the plan only, without containers and without the documentation
check. The changed-files mode of `just fast` runs no production build; its `full` plan and `just check` do. Examples:

```sh
just fast main frontend/src/features/tasks/taskEditor.test.tsx
just fast main frontend/src/features/tasks
just fast main OpenApiContractTest
```

## Formatting

```sh
just format <BASE>
```

Runs prettier `--write` on the changed frontend files and `spotless:apply` limited to the changed
Java files (`-DspotlessFiles`), then prints `git diff --stat`. It never formats the whole repository.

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

Run `just --list` for the available recipes. The recipes use the host UID and GID on Linux, initialize cache volume permissions and isolate volumes per checkout. On Windows the justfile uses Git Bash at `C:/Program Files/Git/bin/bash.exe`; use `just --shell <path-to-bash>` if it is installed elsewhere.
