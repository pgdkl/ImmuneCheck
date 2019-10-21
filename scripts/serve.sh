#!/usr/bin/env bash
# Serve the static prototype locally on http://localhost:8000
set -euo pipefail
cd "$(dirname "$0")/.."
echo "ImmuneCheck prototype: http://localhost:8000"
python3 -m http.server "${1:-8000}"
