#!/usr/bin/env bash
# Check that every image path in src/game/assets.ts exists under public/.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
source "$HERE/env.sh"

exec "$ASSETGEN_VENV/bin/python" "$HERE/verify.py" "$@"
