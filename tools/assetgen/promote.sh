#!/usr/bin/env bash
# Wrapper for promote.py.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
source "$HERE/env.sh"

exec "$ASSETGEN_VENV/bin/python" "$HERE/promote.py" "$@"
