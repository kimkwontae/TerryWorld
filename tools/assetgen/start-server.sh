#!/usr/bin/env bash
# Start the local ComfyUI server for asset generation.
#
#   ./tools/assetgen/start-server.sh
#
# Then, in another terminal:
#   ./tools/assetgen/generate.sh --only animal-cow
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
source "$HERE/env.sh"

CKPT_PATH="$COMFYUI_DIR/models/checkpoints/$CHECKPOINT"
if [ ! -s "$CKPT_PATH" ]; then
  echo "Missing checkpoint: $CKPT_PATH" >&2
  echo "Run $HERE/setup.sh first." >&2
  exit 1
fi

cd "$COMFYUI_DIR"
echo "ComfyUI: http://127.0.0.1:$PORT  (checkpoint: $CHECKPOINT)"
# --reserve-vram keeps GNOME/desktop headroom on the 8GB card.
# --fp32-vae avoids the SDXL fp16 VAE NaN/black-image problem on Pascal.
exec "$ASSETGEN_VENV/bin/python" main.py \
  --listen 127.0.0.1 \
  --port "$PORT" \
  --reserve-vram "$RESERVE_VRAM" \
  --fp32-vae \
  --preview-method none
