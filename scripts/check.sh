#!/usr/bin/env bash
# Syntax-check every JavaScript module and run the Node test suite.
set -euo pipefail

cd "$(dirname "$0")/.."

status=0
while IFS= read -r -d '' file; do
    if ! node --check "$file"; then
        echo "Syntax error: $file" >&2
        status=1
    fi
done < <(find js tests -name '*.js' -print0)

if [ "$status" -eq 0 ]; then
    echo "JavaScript syntax OK"
fi

node --test || status=1
exit "$status"
