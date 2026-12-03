#!/usr/bin/env bash
# Wrapper so the generator runs with the pipeline venv, from any cwd.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
source "$HERE/env.sh"

if [ ! -x "$ASSETGEN_VENV/bin/python" ]; then
  echo "Asset pipeline is not installed. Run $HERE/setup.sh first." >&2
  exit 1
fi

exec "$ASSETGEN_VENV/bin/python" "$HERE/generate.py" "$@"
