#!/usr/bin/env bash
# Universal compact test runner (<= 8.8 KB) for agent prompts.
# Auto-detects pytest or npm test if no command arguments are given.
set -uo pipefail
AGY_FAST="${AGY_FAST_MCP:-$HOME/.gemini/config/plugins/agy-fast/dist/mcp-server.mjs}"

if [[ $# -eq 0 ]]; then
  if [[ -f "package.json" ]]; then
    set -- "npm test"
  elif [[ -f "pyproject.toml" || -d "tests" ]]; then
    set -- "python -m pytest -q"
  else
    echo "- [FAIL 2] No default test command found; pass a command explicitly."
    exit 2
  fi
fi

if command -v node >/dev/null && [[ -f "$AGY_FAST" ]]; then
  exec node "$AGY_FAST" --cli check --compact --timeout "${CHECK_TIMEOUT:-300}" "$@"
fi

rc=0
for cmd in "$@"; do
  out="$(bash -c "$cmd" 2>&1)"; code=$?
  [[ $code -eq 0 ]] && echo "- [PASS] $cmd" || { echo "- [FAIL $code] $cmd"; rc=1; }
  [[ $code -ne 0 ]] && printf '%s\n' "$out" | tail -n 25 | sed 's/^/    /'
done
exit $rc
