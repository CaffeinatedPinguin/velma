#!/bin/sh
# Frontend checks in one container, always through the pinned pnpm.
# Usage: frontend-check.sh full
#        frontend-check.sh changed <files relative to frontend/>...
set -eu

mode=${1:-}
case "$mode" in
  full | changed) ;;
  *)
    echo "usage: frontend-check.sh <full|changed> [files...]" >&2
    exit 2
    ;;
esac
shift

if [ ! -f package.json ] && [ -f ../frontend/package.json ]; then
  cd ../frontend
fi

version=$(sed -n 's/.*"packageManager"[[:space:]]*:[[:space:]]*"pnpm@\([^"]*\)".*/\1/p' package.json | sed -n '1p')
if [ -z "$version" ] && [ -f ../ops/dev/compose.yaml ]; then
  version=$(sed -n 's/.*pnpm@\([0-9][^",]*\).*/\1/p' ../ops/dev/compose.yaml | sed -n '1p')
fi
if [ -z "$version" ]; then
  echo "frontend-check.sh: cannot read the pnpm version" >&2
  exit 1
fi

pnpm() {
  npx --yes "pnpm@$version" --store-dir /pnpm-store "$@"
}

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

is_source_code() {
  is_code "$1" || return 1
  is_test_file "$1" && return 1
  return 0
}

has_script() {
  grep -q "\"$1\"[[:space:]]*:" package.json
}

run_prettier() {
  pnpm exec prettier --check --ignore-unknown "$@"
}

run_eslint() {
  pnpm exec eslint --max-warnings 0 "$@"
}

run_test_files() {
  pnpm exec vitest run src/test "$@"
}

run_vitest_related() {
  pnpm exec vitest related --run --passWithNoTests "$@"
}

list_files() {
  predicate=$1
  shift
  for file in "$@"; do
    "$predicate" "$file" || continue
    printf '%s\n' "$file"
  done
}

# Call <command> once with the newline-separated <list>.
run_list() {
  command=$1
  list=$2
  [ -n "$list" ] || return 0
  saved_ifs=$IFS
  IFS='
'
  set -f
  set -- $list
  set +f
  IFS=$saved_ifs
  "$command" "$@"
}

# Call <command> once with the files accepted by <predicate>.
select_files() {
  predicate=$1
  command=$2
  shift 2
  run_list "$command" "$(list_files "$predicate" "$@")"
}

pnpm install --frozen-lockfile

if [ "$mode" = full ]; then
  pnpm run format:check
  pnpm run lint
  if has_script check:api; then
    pnpm run check:api
  fi
  pnpm exec tsc -b
  pnpm exec vitest run
  pnpm exec vite build
  exit 0
fi

select_files is_formattable run_prettier "$@"
select_files is_code run_eslint "$@"
if has_script check:api; then
  pnpm run check:api
fi
pnpm exec tsc -b
test_files=$(list_files is_test_file "$@")
if [ -n "$test_files" ]; then
  run_list run_test_files "$test_files"
else
  run_test_files
fi
select_files is_source_code run_vitest_related "$@"
