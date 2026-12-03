#!/usr/bin/env bash
# Shared environment for the local AI asset pipeline.
# Runtime (venv, ComfyUI, model weights) lives outside the game repo.
set -euo pipefail

ASSETGEN_ROOT="${ASSETGEN_ROOT:-$HOME/.local/share/terryworld-assetgen}"
COMFYUI_DIR="${COMFYUI_DIR:-$ASSETGEN_ROOT/ComfyUI}"
ASSETGEN_VENV="${ASSETGEN_VENV:-$ASSETGEN_ROOT/venv}"
COMFYUI_URL="${COMFYUI_URL:-http://127.0.0.1:8188}"
CHECKPOINT="${CHECKPOINT:-Juggernaut-XL_v9_RunDiffusionPhoto_v2.safetensors}"
ALPHA_MODEL="${ALPHA_MODEL:-isnet-general-use}"
PORT="${PORT:-8188}"
RESERVE_VRAM="${RESERVE_VRAM:-0.6}"

export ASSETGEN_ROOT COMFYUI_DIR ASSETGEN_VENV COMFYUI_URL CHECKPOINT ALPHA_MODEL PORT RESERVE_VRAM
