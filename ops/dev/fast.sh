#!/usr/bin/env bash
# Plan and run the checks a change needs: one frontend container, one server container.
# Usage: fast.sh <BASE> [selector...]
set -uo pipefail

usage() {
  echo "usage: fast.sh <BASE> [selector...]" >&2
  exit 2
}

[ "$#" -ge 1 ] || usage
base=$1
shift
selectors=("$@")

root=$(git rev-parse --show-toplevel 2>/dev/null) || {
  echo "fast.sh: not a git repository" >&2
  exit 2
}
cd "$root" || exit 2

is_code() {
  case "$1" in
    *.ts | *.tsx | *.js | *.jsx | *.mjs | *.cjs) return 0 ;;
  esac
  return 1
}

is_formattable() {
  is_code "$1" && return 0
  case "$1" in
    *.json | *.jsonc | *.css | *.scss | *.md | *.yaml | *.yml | *.html) return 0 ;;
  esac
  return 1
}

is_test_file() {
  case "$1" in
    *.test.* | *.spec.*) return 0 ;;
  esac
  return 1
}

array_contains() {
  local needle=$1 item
  shift
  for item in "$@"; do
    [ "$item" = "$needle" ] && return 0
  done
  return 1
}

java_test_class_exists() {
  local name=$1 file
  while IFS= read -r -d '' file; do
    [ "${file##*/}" = "$name.java" ] && return 0
  done < <(git ls-files --cached --others --exclude-standard -z -- server/src/test/java)
  return 1
}

add_existing_test() {
  local name=$1
  java_test_class_exists "$name" || return 0
  array_contains "$name" "${required[@]}" || required+=("$name")
}

add_main_tests() {
  local name=$1 file base class
  while IFS= read -r -d '' file; do
    base=${file##*/}
    case "$base" in
      "$name"*Test.java)
        class=${base%.java}
        array_contains "$class" "${required[@]}" || required+=("$class")
        ;;
    esac
  done < <(git ls-files --cached --others --exclude-standard -z -- server/src/test/java)
}

changed=()
base_known=1
if git rev-parse --verify -q "$base^{commit}" >/dev/null 2>&1; then
  while IFS= read -r -d '' path; do
    changed+=("$path")
  done < <(git diff --no-renames --name-only -z "$base" --)
else
  base_known=0
  echo "fast.sh: unknown base $base, running full checks" >&2
fi
while IFS= read -r -d '' path; do
  changed+=("$path")
done < <(git ls-files --others --exclude-standard -z)

frontend_selectors=()
java_selectors=()
for selector in "${selectors[@]}"; do
  selector=${selector#./}
  if [ -z "$selector" ]; then
    echo "fast.sh: empty selector" >&2
    exit 2
  fi
  if [[ $selector == frontend/* ]]; then
    if [ -d "$selector" ]; then
      found=0
      while IFS= read -r -d '' file; do
        if is_test_file "$file"; then
          frontend_selectors+=("${file#frontend/}")
          found=1
        fi
      done < <(git ls-files --cached --others --exclude-standard -z -- "$selector")
      if [ "$found" = 0 ]; then
        echo "fast.sh: no test files in selector $selector" >&2
        exit 2
      fi
    elif [ -f "$selector" ]; then
      frontend_selectors+=("${selector#frontend/}")
    else
      echo "fast.sh: unknown selector $selector" >&2
      exit 2
    fi
    continue
  fi

  if [[ $selector == */* || $selector == *.java ]]; then
    if [ ! -f "$selector" ]; then
      echo "fast.sh: unknown selector $selector" >&2
      exit 2
    fi
    name=${selector##*/}
    java_selectors+=("${name%.java}")
    continue
  fi

  if ! java_test_class_exists "$selector"; then
    echo "fast.sh: unknown selector $selector" >&2
    exit 2
  fi
  java_selectors+=("$selector")
done

frontend_full=0
frontend_changed=0
server_full=0
java_main_changed=0
java_test_changed=0
postgres_docs_changed=0
if [ "$base_known" = 0 ]; then
  frontend_full=1
  server_full=1
fi
changed_test_classes=()
changed_main_classes=()
for path in "${changed[@]}"; do
  case "$path" in
    justfile | ops/dev/*)
      frontend_full=1
      server_full=1
      ;;
    api/*)
      frontend_full=1
      server_full=1
      ;;
    docs/decisions/*postgresql-only.md)
      postgres_docs_changed=1
      ;;
    frontend/src/app/* | frontend/src/routes/* | frontend/src/shared/*)
      frontend_full=1
      ;;
    frontend/src/test/*)
      if is_test_file "$path"; then
        frontend_changed=1
      else
        frontend_full=1
      fi
      ;;
    frontend/src/*)
      frontend_changed=1
      ;;
    frontend/*)
      frontend_full=1
      ;;
    pom.xml | server/pom.xml | lombok.config | mvnw* | .mvn/* | config/*)
      server_full=1
      ;;
    server/src/main/resources/*)
      server_full=1
      ;;
    server/src/test/*)
      if [[ $path == *Test.java ]]; then
        java_test_changed=1
        if [ -f "$path" ]; then
          name=${path##*/}
          changed_test_classes+=("${name%.java}")
        fi
      else
        server_full=1
      fi
      ;;
    server/src/main/*)
      java_main_changed=1
      if [[ $path == *.java ]]; then
        name=${path##*/}
        changed_main_classes+=("${name%.java}")
      fi
      ;;
  esac
done

if [ "$frontend_full" = 1 ]; then
  frontend_mode=full
elif [ "$frontend_changed" = 1 ] || [ "${#frontend_selectors[@]}" -gt 0 ]; then
  frontend_mode=changed
else
  frontend_mode=skip
fi

if [ "$server_full" = 1 ]; then
  server_mode=full
elif [ "$java_main_changed" = 1 ]; then
  if [ "${#java_selectors[@]}" -eq 0 ] && [ "${#changed_test_classes[@]}" -eq 0 ]; then
    server_mode=full
  else
    server_mode=targeted
  fi
elif [ "${#changed_test_classes[@]}" -gt 0 ] || [ "${#java_selectors[@]}" -gt 0 ] ||
  [ "$java_test_changed" = 1 ] || [ "$postgres_docs_changed" = 1 ]; then
  server_mode=targeted
else
  server_mode=skip
fi

required=()
if [ "$server_mode" = targeted ]; then
  for name in "${changed_test_classes[@]}" "${java_selectors[@]}"; do
    array_contains "$name" "${required[@]}" || required+=("$name")
  done
  if [ "$java_main_changed" = 1 ]; then
    for name in "${changed_main_classes[@]}"; do
      add_main_tests "$name"
    done
    for name in \
      PostgresOnlyRegistryTest \
      IntegrationContextGuardTest \
      ErrorCodeContractTest \
      ErrorCodeWireFormatTest \
      ControllersUseSpringHttpStatusTest \
      ConstraintErrorCodesTest \
      SecurityFilterChainTest \
      ExceptionNamingTest; do
      add_existing_test "$name"
    done
    for name in ArchitectureTest ServerConventionsTest OpenApiContractTest; do
      add_existing_test "$name"
    done
    while IFS= read -r -d '' file; do
      case "${file##*/}" in
        *IsolationContractTest.java)
          name=${file##*/}
          name=${name%.java}
          array_contains "$name" "${required[@]}" || required+=("$name")
          ;;
      esac
    done < <(git ls-files --cached --others --exclude-standard -z -- server/src/test/java)
  fi
  if [ "$postgres_docs_changed" = 1 ]; then
    add_existing_test PostgresOnlyRegistryTest
  fi
  if [ "${#required[@]}" -eq 0 ]; then
    server_mode=full
  fi
fi

frontend_files=()
prettier_files=()
eslint_files=()
for path in "${changed[@]}"; do
  [[ $path == frontend/* ]] || continue
  [ -f "$path" ] || continue
  file=${path#frontend/}
  array_contains "$file" "${frontend_files[@]}" || frontend_files+=("$file")
  if is_formattable "$file"; then
    prettier_files+=("$file")
  fi
  if is_code "$file"; then
    eslint_files+=("$file")
  fi
done
vitest_files=("${eslint_files[@]}")
for file in "${frontend_selectors[@]}"; do
  array_contains "$file" "${vitest_files[@]}" || vitest_files+=("$file")
done

printf 'frontend: %s\n' "$frontend_mode"
for file in "${prettier_files[@]}"; do
  printf 'prettier: %s\n' "$file"
done
for file in "${eslint_files[@]}"; do
  printf 'eslint: %s\n' "$file"
done
for file in "${vitest_files[@]}"; do
  printf 'vitest: %s\n' "$file"
done
printf 'server: %s\n' "$server_mode"
for name in "${required[@]}"; do
  printf 'java-test: %s\n' "$name"
done

if [ "${DRY_RUN:-}" = 1 ]; then
  exit 0
fi

if command -v just >/dev/null 2>&1; then
  just docs || exit $?
else
  bash scripts/ci.sh || exit $?
fi

# shellcheck source=ops/dev/parallel.sh
. ops/dev/parallel.sh

if [ "$server_mode" != skip ]; then
  rm -rf server/target/surefire-reports
fi

parallel_setup
if [ "$frontend_mode" = full ]; then
  parallel_start node bash ops/dev/stack.sh node dist sh /workspace/ops/dev/frontend-check.sh full
elif [ "$frontend_mode" = changed ]; then
  frontend_args=("${frontend_files[@]}")
  for file in "${frontend_selectors[@]}"; do
    array_contains "$file" "${frontend_args[@]}" || frontend_args+=("$file")
  done
  parallel_start node bash ops/dev/stack.sh node none \
    sh /workspace/ops/dev/frontend-check.sh changed "${frontend_args[@]}"
fi
if [ "$server_mode" = full ]; then
  parallel_start java bash ops/dev/stack.sh java server ./mvnw verify
elif [ "$server_mode" = targeted ]; then
  classes=""
  for name in "${required[@]}"; do
    classes="${classes:+$classes,}$name"
  done
  parallel_start java bash ops/dev/stack.sh java server ./mvnw -pl server test "-Dtest=$classes" \
    checkstyle:check@checkstyle-check checkstyle:check@checkstyle-test spotless:check
fi

status=0
if [ "${#parallel_pids[@]}" -gt 0 ]; then
  parallel_wait || status=$?
fi
parallel_cleanup

if [ "$status" -eq 0 ] && [ "$server_mode" = targeted ]; then
  bash ops/dev/check-reports.sh server/target/surefire-reports "${required[@]}" || status=$?
fi
exit "$status"
