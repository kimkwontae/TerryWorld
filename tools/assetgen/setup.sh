#!/usr/bin/env bash
# Install the local asset-generation runtime (idempotent).
#
#   ./tools/assetgen/setup.sh
#
# Installs: uv, Python 3.12 venv, PyTorch (CUDA 12.4, sm_61/Pascal safe),
# ComfyUI, rembg, and the SDXL checkpoint. Everything heavy goes to
# $ASSETGEN_ROOT (default ~/.local/share/terryworld-assetgen).
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
source "$HERE/env.sh"

CHECKPOINT_URL="${CHECKPOINT_URL:-https://huggingface.co/RunDiffusion/Juggernaut-XL-v9/resolve/main/Juggernaut-XL_v9_RunDiffusionPhoto_v2.safetensors}"

step() { printf '\n==> %s\n' "$1"; }

step "uv"
if ! command -v uv >/dev/null 2>&1; then
  export PATH="$HOME/.local/bin:$PATH"
  curl -LsSf https://astral.sh/uv/install.sh | sh
fi
export PATH="$HOME/.local/bin:$PATH"
uv --version

step "Python 3.12"
if [ ! -x "$ASSETGEN_VENV/bin/python" ]; then
  mkdir -p "$ASSETGEN_ROOT"
  uv venv --python 3.12 "$ASSETGEN_VENV"
fi
"$ASSETGEN_VENV/bin/python" --version

step "PyTorch 2.9.1 + CUDA 12.6 (Pascal sm_61 support)"
if ! "$ASSETGEN_VENV/bin/python" -c 'import torch; assert torch.__version__.startswith("2.9.1")' >/dev/null 2>&1; then
  uv pip install --python "$ASSETGEN_VENV/bin/python" \
    torch==2.9.1 torchvision==0.24.1 \
    --index-url https://download.pytorch.org/whl/cu126
fi

step "ComfyUI"
if [ ! -d "$COMFYUI_DIR/.git" ]; then
  git clone --depth 1 https://github.com/comfyanonymous/ComfyUI.git "$COMFYUI_DIR"
fi
uv pip install --python "$ASSETGEN_VENV/bin/python" -r "$COMFYUI_DIR/requirements.txt"

step "rembg + helper libraries"
uv pip install --python "$ASSETGEN_VENV/bin/python" "rembg[cpu]" requests pillow tqdm

step "SDXL checkpoint ($CHECKPOINT)"
CKPT_PATH="$COMFYUI_DIR/models/checkpoints/$CHECKPOINT"
mkdir -p "$COMFYUI_DIR/models/checkpoints" "$COMFYUI_DIR/models/loras"
if [ ! -s "$CKPT_PATH" ]; then
  curl -L --fail --retry 3 -C - -o "$CKPT_PATH" "$CHECKPOINT_URL"
fi
ls -lh "$CKPT_PATH"

step "Alpha model ($ALPHA_MODEL)"
"$ASSETGEN_VENV/bin/python" - "$ALPHA_MODEL" <<'PY'
import sys
from rembg import new_session
model = sys.argv[1]
new_session(model)
print("alpha model ready:", model)
PY

step "Verification"
"$ASSETGEN_VENV/bin/python" - <<'PY'
import torch
print("torch", torch.__version__, "cuda", torch.cuda.is_available())
print("device", torch.cuda.get_device_name(0), "cc", torch.cuda.get_device_capability(0))
x = torch.randn(256, 256, device="cuda")
(x @ x.T).sum().item()
print("cuda matmul OK")
PY

printf '\nDone. Start the server with: %s/start-server.sh\n' "$HERE"
