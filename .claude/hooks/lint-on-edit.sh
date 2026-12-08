#!/bin/bash
set -uo pipefail

ROOT="${CLAUDE_PROJECT_DIR:-$(pwd)}"
FILE=$(jq -r '.tool_input.file_path // empty')
[[ -z "$FILE" || ! -f "$FILE" ]] && exit 0

case "$FILE" in
  *.py)
    OUT=$(cd "$ROOT" && uvx --quiet ruff@0.17.6 check --quiet --output-format concise --force-exclude "$FILE" 2>&1)
    ;;
  "$ROOT"/client/*.js|"$ROOT"/client/*.mjs|"$ROOT"/client/*.vue)
    OUT=$(cd "$ROOT/client" && ./node_modules/.bin/oxlint --deny-warnings "$FILE" 2>&1)
    ;;
  *)
    exit 0
    ;;
esac

if [[ $? -ne 0 ]]; then
  echo "Lint policy violations in $FILE — fix them before continuing:" >&2
  echo "$OUT" >&2
  exit 2
fi
exit 0
