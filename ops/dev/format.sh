#!/usr/bin/env bash
# Format only the files changed since BASE: prettier for the frontend, spotless for Java.
# Usage: format.sh <BASE>
set -uo pipefail

usage() {
  echo "usage: format.sh <BASE>" >&2
  exit 2
}

[ "$#" -ge 1 ] || usage
base=$1

root=$(git rev-parse --show-toplevel 2>/dev/null) || {
  echo "format.sh: not a git repository" >&2
  exit 2
}
cd "$root" || exit 2
git rev-parse --verify -q "$base^{commit}" >/dev/null 2>&1 || {
  echo "format.sh: unknown base $base" >&2
  exit 2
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

changed=()
while IFS= read -r -d '' path; do
  changed+=("$path")
done < <(git diff --no-renames --name-only -z "$base" --)
while IFS= read -r -d '' path; do
  changed+=("$path")
done < <(git ls-files --others --exclude-standard -z)

frontend=()
java=()
for path in "${changed[@]}"; do
  [ -f "$path" ] || continue
  case "$path" in
    frontend/*)
      file=${path#frontend/}
      is_formattable "$file" && frontend+=("$file")
      ;;
    server/*.java)
      java+=("$path")
      ;;
  esac
done

if [ "${#frontend[@]}" -gt 0 ]; then
  bash ops/dev/run.sh node exec prettier --write "${frontend[@]}" || exit $?
fi

if [ "${#java[@]}" -gt 0 ]; then
  files=""
  for path in "${java[@]}"; do
    escaped=$(printf '%s' "/workspace/$path" | sed 's![][\\.^$*+?(){}|]!\\&!g')
    files="${files:+$files|}.*$escaped"
  done
  bash ops/dev/run.sh java spotless:apply "-DspotlessFiles=$files" || exit $?
fi

git diff --stat
