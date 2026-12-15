# Container development

Run from the repository root with Git, Bash, GNU Make and Docker Compose.
Follow the [first start instructions](../README.md#uruchomienie) to configure the database and login.

Run the same targets on both systems. GNU Make loads `ops/make/windows.mk` on Windows
(`OS=Windows_NT`). From PowerShell or Git Bash, Make uses `git var GIT_SHELL_PATH`
to locate Bash and awk from Git for Windows. This leaves the parent shell's PATH unchanged.
On Debian and other Linux hosts,
`ops/make/debian.mk` selects Bash and passes the host UID, GID and Docker socket group
to development containers. All recipes stay in the root `Makefile`.

| Command | Result |
|---|---|
| `make` | Show help |
| `make up` | Build from source, start the stack and wait for the nginx probe of the API |
| `make down` | Stop the stack and retain the volumes |
| `make logs` | Follow the last 100 log lines and new entries |
| `make build` | Build both images without credentials, or select `S=backend` or `S=frontend` |
| `make dev` | Install dependencies from the lockfile and start Vite |
| `make check` | Check docs, tooling, frontend and backend |
| `make fast` | Check changes since `origin/main` or a custom `BASE` |
| `make format BASE=origin/main` | Format changed files |
| `make run S=java A="verify"` | Run Maven or use `S=node` for pnpm |

If startup times out, run `docker compose --project-directory ops/app ps -a` and `make logs`.
Use `docker version` to check the daemon and `docker compose --project-directory ops/app config -q`
to validate the application configuration without printing secrets.

Both Dockerfiles use the repository root as the build context with separate allowlists.
Each runtime image copies its own output directly from its build stage. The image builds
never mount development volumes.

### Rebuilding after a source change

Run `make up` to rebuild and start the stack, or `make build` for images only. Keep the
same BuildKit builder across runs. Its cache survives `make down` but can be evicted.

- React edits reuse the installed `node_modules` layer. Keep source files and the OpenAPI
  contract after the dependency install in the nginx Dockerfile. Changes to `package.json`,
  `pnpm-lock.yaml` or `pnpm-workspace.yaml` rerun installation using the cached pnpm store.
- Java edits rerun Maven with the `velma-maven` cache mounted at `/root/.m2`. This preserves
  the wrapper distribution, plugins and dependencies. Compiled classes stay in the build stage.
- To inspect reuse, run `BUILDKIT_PROGRESS=plain make build` in Bash. After a React edit,
  expect `CACHED` on pnpm install and Maven package. After a Java edit, expect `CACHED`
  on the frontend build. Maven package runs again and uses the existing local repository.

With the database configured, `docker compose up -d --build --wait --wait-timeout 120`
from `ops/app` also works on a clean checkout.

For frontend development run `make up`, then `make dev` for Vite on port 5173.
Vite proxies to the host's nginx on port 8080. For a different port, export `VELMA_PORT`
in the shell running both commands, or set `DEV_BACKEND_URL` for Vite explicitly.
The development stack does not load application secrets from `ops/app/.env`.

## Verification

```sh
make check
bash scripts/ci.sh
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
generator, `spotless:apply`, an OpenAPI update, `pnpm add`) changes them on the host.
`make check` and `make fast` set `DEV_COPY=1`. Then `run.sh` feeds `git ls-files` (tracked plus untracked,
deleted files and submodule entries left out) to the entrypoint, which unpacks exactly those files
into `/work` and runs there. Only the test reports in `server/target/surefire-reports`
are copied back, including on failure. The copy has its own
`node-modules-check` volume, so checks and a running dev server do not share `node_modules`.

`make check` prints the logs of both stacks and fails when either fails. Ctrl+C removes the named
containers.

## Fast checks

```sh
make fast BASE=<BASE> T="<selector> ..."
```

`BASE` defaults to `origin/main` for `make fast`. Changes are `git diff` against it plus untracked files. An unknown `BASE` prints a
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
bash ops/dev/test.sh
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

The Java service mounts the Docker socket for Testcontainers. This grants access to the Docker daemon. Docker Desktop must be running; on Linux the container must be able to access the daemon socket. Dependencies and node_modules are stored in Docker volumes.

Run `make help` for the available targets. Development containers use the host UID and GID on Linux and isolate volumes per checkout. On Windows, keep GNU Make and Git for Windows on PATH.
