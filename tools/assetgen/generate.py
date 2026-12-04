#!/usr/bin/env python3
"""Batch asset generator for TerryWorld.

Sends txt2img jobs to a running ComfyUI server, removes the background with
rembg, crops/pads to a square, resizes to the game's sprite size, and records
every generation in a manifest (model, prompt, seed, alpha model, date).

Typical use:
    ./tools/assetgen/start-server.sh            # terminal 1
    ./tools/assetgen/generate.sh --only animal-cow
    ./tools/assetgen/generate.sh --limit 8
"""
from __future__ import annotations

import argparse
import fnmatch
import io
import json
import os
import random
import sys
import time
import zlib
from datetime import datetime, timezone
from pathlib import Path

import requests
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parent.parent
DEFAULT_SPEC = HERE / "spec.json"
DEFAULT_PROMPTS = HERE / "prompts.json"
DEFAULT_OUT = REPO_ROOT / "public" / "assets" / "generated"


def load_json(path: Path) -> dict:
    with path.open(encoding="utf-8") as fh:
        return json.load(fh)


def resolve(path: str | None, default: Path) -> Path:
    if not path:
        return default
    p = Path(path).expanduser()
    return p if p.is_absolute() else (REPO_ROOT / p)


def category_suffix(cfg: dict, category: str) -> str:
    return cfg.get("categories", {}).get(category, "")


def build_prompt(cfg: dict, item: dict) -> tuple[str, str]:
    # Subject first: SDXL weights early tokens heavily, and the subject is what
    # accuracy depends on. Style/background hints come afterwards.
    prefix = cfg["style_prefix"]
    suffix = item.get("style") or category_suffix(cfg, item["category"])
    prompt = ", ".join(p for p in (item["subject"], prefix, suffix) if p)
    negative = item.get("negative") or cfg["negative"]
    return prompt, negative


def load_clip(device: str):
    from transformers import CLIPModel, CLIPProcessor

    name = "openai/clip-vit-base-patch32"
    model = CLIPModel.from_pretrained(name).to(device).eval()
    processor = CLIPProcessor.from_pretrained(name)
    return model, processor


SOLID_ALPHA = 96


def solid_mask(image: Image.Image):
    import numpy as np

    return np.array(image.getchannel("A")) > SOLID_ALPHA


def analyze_cutout(cut: Image.Image) -> tuple[int, bool]:
    """Return (large_object_count, touches_border) for a raw alpha cutout.

    Faint rembg halos are ignored so only the actually visible object counts.
    A cutout whose solid pixels touch the frame means the subject was cropped
    by the camera and should be ranked down.
    """
    import numpy as np
    from scipy import ndimage

    mask = solid_mask(cut)
    if not mask.any():
        return 0, False
    labels, count = ndimage.label(mask)
    if count == 0:
        return 0, False
    sizes = np.bincount(labels.ravel())[1:]
    main = int(sizes.max())
    parts = int((sizes >= main * 0.2).sum())
    touches = bool(
        mask[0, :].any()
        or mask[-1, :].any()
        or mask[:, 0].any()
        or mask[:, -1].any()
    )
    return parts, touches


def large_components(image: Image.Image) -> int:
    """Count big disconnected objects in an RGBA sprite (ignores tiny detached bits)."""
    parts, _ = analyze_cutout(image)
    return parts


def clip_alignment(model, processor, image: Image.Image, subject: str, device: str) -> float:
    """Cosine similarity between the image and the subject text (higher is better)."""
    import torch
    import torch.nn.functional as F

    inputs = processor(text=[subject], images=image.convert("RGB"), return_tensors="pt", padding=True)
    inputs = {k: v.to(device) for k, v in inputs.items()}
    with torch.no_grad():
        out = model(**inputs)
    return float(F.cosine_similarity(out.image_embeds[0], out.text_embeds[0], dim=0))


def seed_for(base: int, key: str) -> int:
    return (base + zlib.crc32(key.encode("utf-8"))) & 0xFFFFFFFF


def build_workflow(
    checkpoint: str,
    prompt: str,
    negative: str,
    seed: int,
    steps: int,
    cfg_scale: float,
    width: int,
    height: int,
    prefix: str,
    lora: str | None = None,
    lora_strength: float = 0.8,
) -> dict:
    model_ref = ["1", 0]
    clip_ref = ["1", 1]
    wf = {
        "1": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": checkpoint}},
    }
    if lora:
        wf["8"] = {
            "class_type": "LoraLoader",
            "inputs": {
                "lora_name": lora,
                "strength_model": lora_strength,
                "strength_clip": lora_strength,
                "model": model_ref,
                "clip": clip_ref,
            },
        }
        model_ref = ["8", 0]
        clip_ref = ["8", 1]
    wf.update(
        {
            "2": {"class_type": "CLIPTextEncode", "inputs": {"text": prompt, "clip": clip_ref}},
            "3": {"class_type": "CLIPTextEncode", "inputs": {"text": negative, "clip": clip_ref}},
            "4": {"class_type": "EmptyLatentImage", "inputs": {"width": width, "height": height, "batch_size": 1}},
            "5": {
                "class_type": "KSampler",
                "inputs": {
                    "seed": seed,
                    "steps": steps,
                    "cfg": cfg_scale,
                    "sampler_name": "dpmpp_2m",
                    "scheduler": "karras",
                    "denoise": 1.0,
                    "model": model_ref,
                    "positive": ["2", 0],
                    "negative": ["3", 0],
                    "latent_image": ["4", 0],
                },
            },
            "6": {"class_type": "VAEDecode", "inputs": {"samples": ["5", 0], "vae": ["1", 2]}},
            "7": {"class_type": "SaveImage", "inputs": {"filename_prefix": prefix, "images": ["6", 0]}},
        }
    )
    return wf


def queue_prompt(server: str, workflow: dict) -> str:
    res = requests.post(f"{server}/prompt", json={"prompt": workflow}, timeout=60)
    if res.status_code != 200:
        raise RuntimeError(f"ComfyUI rejected the workflow ({res.status_code}): {res.text[:500]}")
    data = res.json()
    if "prompt_id" not in data:
        raise RuntimeError(f"Unexpected /prompt response: {data}")
    return data["prompt_id"]


def wait_for_image(server: str, prompt_id: str, timeout: float) -> dict:
    deadline = time.time() + timeout
    while time.time() < deadline:
        res = requests.get(f"{server}/history/{prompt_id}", timeout=60)
        res.raise_for_status()
        history = res.json()
        if prompt_id in history:
            entry = history[prompt_id]
            status = entry.get("status", {})
            if status.get("status_str") == "error":
                raise RuntimeError(f"ComfyUI execution error: {json.dumps(status)[:800]}")
            for node_output in entry.get("outputs", {}).values():
                for image in node_output.get("images", []):
                    return image
            raise RuntimeError("Workflow finished without an output image")
        time.sleep(1.0)
    raise TimeoutError(f"Timed out after {timeout:.0f}s waiting for {prompt_id}")


def fetch_image(server: str, image: dict) -> bytes:
    res = requests.get(
        f"{server}/view",
        params={
            "filename": image["filename"],
            "subfolder": image.get("subfolder", ""),
            "type": image.get("type", "output"),
        },
        timeout=120,
    )
    res.raise_for_status()
    return res.content


def normalize_cutout(cut: Image.Image, out_size: tuple[int, int], fill: float = 0.88) -> Image.Image:
    """Keep only the main object, crop it tight and scale it to fill the canvas.

    rembg often leaves a faint halo plus detached specks (seeds, leaves,
    sparkles). The halo makes the alpha bbox much larger than the visible
    object, so the sprite looks tiny. We therefore analyse the *solid* alpha
    only, keep the largest connected component (plus a 2px anti-aliasing
    dilation), and crop to its bounds.
    """
    import numpy as np
    from scipy import ndimage

    cut = cut.convert("RGBA")
    alpha = np.array(cut.getchannel("A"))
    solid = alpha > SOLID_ALPHA
    labels, count = ndimage.label(solid)
    if count:
        sizes = np.bincount(labels.ravel())[1:]
        main = int(sizes.argmax()) + 1
        keep = ndimage.binary_dilation(labels == main, iterations=2)
        alpha[~keep] = 0
        cut.putalpha(Image.fromarray(alpha))
        ys, xs = np.where(labels == main)
        x0, x1 = int(xs.min()), int(xs.max())
        y0, y1 = int(ys.min()), int(ys.max())
        pad = int(max(x1 - x0, y1 - y0) * 0.04)
        cut = cut.crop(
            (
                max(0, x0 - pad),
                max(0, y0 - pad),
                min(cut.width, x1 + pad + 1),
                min(cut.height, y1 + pad + 1),
            )
        )

    target_w, target_h = out_size
    w, h = cut.size
    scale = min(target_w * fill / w, target_h * fill / h)
    nw, nh = max(1, round(w * scale)), max(1, round(h * scale))
    cut = cut.resize((nw, nh), Image.LANCZOS)

    canvas = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    canvas.paste(cut, ((target_w - nw) // 2, (target_h - nh) // 2), cut)
    return canvas


def postprocess(
    raw: bytes, alpha: bool, session, out_size: tuple[int, int]
) -> tuple[Image.Image, int, bool]:
    img = Image.open(io.BytesIO(raw)).convert("RGB")
    if alpha:
        from rembg import remove

        cut = remove(img, session=session)
        parts, touches = analyze_cutout(cut)
        return normalize_cutout(cut, out_size), parts, touches
    return img.resize(out_size, Image.LANCZOS), 1, False


def write_manifest(path: Path, data: dict) -> None:
    tmp = path.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(path)


def write_contact_sheet(out_dir: Path, manifest: dict, cols: int = 8, cell: int = 192) -> Path | None:
    entries = []
    for key, meta in sorted(manifest.get("items", {}).items()):
        path = out_dir / meta["file"]
        if path.exists():
            entries.append((key, path))
    if not entries:
        return None
    rows = (len(entries) + cols - 1) // cols
    label_h = 16
    sheet = Image.new("RGB", (cols * cell, rows * (cell + label_h)), (245, 245, 245))
    draw = ImageDraw.Draw(sheet)
    for index, (key, path) in enumerate(entries):
        img = Image.open(path).convert("RGBA")
        img.thumbnail((cell - 8, cell - 8), Image.LANCZOS)
        x = (index % cols) * cell + (cell - img.width) // 2
        y = (index // cols) * (cell + label_h) + (cell - img.height) // 2
        bg = Image.new("RGB", img.size, (255, 255, 255))
        bg.paste(img, mask=img.split()[3])
        sheet.paste(bg, (x, y))
        draw.text(((index % cols) * cell + 4, (index // cols) * (cell + label_h) + cell), key, fill=(0, 0, 0))
    path = out_dir / "_contact-sheet.png"
    sheet.save(path)
    return path


def main() -> int:
    ap = argparse.ArgumentParser(description="Generate TerryWorld assets with local ComfyUI + SDXL.")
    ap.add_argument("--spec", default=str(DEFAULT_SPEC))
    ap.add_argument("--prompts", default=str(DEFAULT_PROMPTS))
    ap.add_argument("--out", default=str(DEFAULT_OUT), help="output directory (default: public/assets/generated)")
    ap.add_argument("--server", default=os.environ.get("COMFYUI_URL", "http://127.0.0.1:8188"))
    ap.add_argument("--only", help="comma-separated keys or glob patterns, e.g. animal-cow,food-*")
    ap.add_argument("--limit", type=int, help="stop after N items")
    ap.add_argument("--size", type=int, default=None, help="final square sprite size (default: spec out_size)")
    ap.add_argument("--steps", type=int, default=None)
    ap.add_argument("--cfg", type=float, default=None)
    ap.add_argument("--seed", type=int, default=20261203, help="base seed; per-key seeds are derived from it")
    ap.add_argument("--lora", help="LoRA filename in ComfyUI/models/loras")
    ap.add_argument("--lora-strength", type=float, default=0.8)
    ap.add_argument("--candidates", type=int, default=1, help="images per key; best CLIP alignment wins (slower)")
    ap.add_argument("--no-contact-sheet", action="store_true")
    ap.add_argument("--no-alpha", action="store_true", help="keep the background (for full-frame backgrounds)")
    ap.add_argument("--overwrite", action="store_true", help="regenerate files that already exist")
    ap.add_argument("--timeout", type=float, default=300.0, help="per-image timeout in seconds")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--list", action="store_true", help="list spec keys and exit")
    args = ap.parse_args()

    spec = load_json(resolve(args.spec, DEFAULT_SPEC))
    cfg = load_json(resolve(args.prompts, DEFAULT_PROMPTS))
    defaults = spec.get("defaults", {})
    checkpoint = os.environ.get("CHECKPOINT", cfg.get("checkpoint"))
    out_dir = resolve(args.out, DEFAULT_OUT)
    out_dir.mkdir(parents=True, exist_ok=True)
    manifest_path = out_dir / "manifest.json"

    patterns = [p.strip() for p in args.only.split(",")] if args.only else None
    items = []
    for item in spec["items"]:
        if patterns and not any(fnmatch.fnmatch(item["key"], pat) for pat in patterns):
            continue
        items.append(item)
    if args.limit:
        items = items[: args.limit]

    if args.list:
        for item in items:
            print(f"{item['key']:<22} {item['category']:<10} {item['subject']}")
        return 0
    if not items:
        print("No spec items matched.", file=sys.stderr)
        return 2

    print(f"server     : {args.server}")
    print(f"checkpoint : {checkpoint}")
    print(f"output     : {out_dir}")
    print(f"items      : {len(items)}")

    session = None
    if not args.no_alpha and not args.dry_run:
        from rembg import new_session

        alpha_model = os.environ.get("ALPHA_MODEL", "isnet-general-use")
        print(f"alpha model: {alpha_model}")
        session = new_session(alpha_model)

    clip_model = clip_proc = None
    device = "cuda"
    if args.candidates > 1 and not args.dry_run:
        import torch

        device = "cuda" if torch.cuda.is_available() else "cpu"
        print(f"clip model : openai/clip-vit-base-patch32 ({device})")
        clip_model, clip_proc = load_clip(device)

    manifest = load_json(manifest_path) if manifest_path.exists() else {
        "generator": "tools/assetgen/generate.py",
        "checkpoint": checkpoint,
        "model_license": cfg.get("license_note", ""),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "items": {},
    }
    manifest["checkpoint"] = checkpoint
    manifest["updated_at"] = datetime.now(timezone.utc).isoformat()

    failures = []
    for index, item in enumerate(items, 1):
        key = item["key"]
        category = item["category"]
        bg = cfg.get("background", {}) if category == "background" else {}
        alpha = bool(item.get("alpha", bg.get("alpha", defaults.get("alpha", True)))) and not args.no_alpha
        width = int(item.get("width", bg.get("width", defaults.get("width", 1024))))
        height = int(item.get("height", bg.get("height", defaults.get("height", 1024))))
        steps = int(args.steps or item.get("steps", bg.get("steps", defaults.get("steps", 30))))
        cfg_scale = float(args.cfg if args.cfg is not None else item.get("cfg", bg.get("cfg", defaults.get("cfg", 6.0))))
        if alpha:
            size = int(args.size or item.get("out_size", defaults.get("out_size", 256)))
            out_size = (
                int(args.size or item.get("out_width", size)),
                int(args.size or item.get("out_height", size)),
            )
        else:
            out_size = (
                int(item.get("out_width", bg.get("out_width", 1280))),
                int(item.get("out_height", bg.get("out_height", 720))),
            )

        prompt, negative = build_prompt(cfg, item)
        if category == "background":
            prompt = ", ".join(p for p in (item["subject"], bg["style_prefix"]) if p)
            negative = item.get("negative") or bg["negative"]

        target = out_dir / f"{key}.png"
        if target.exists() and not args.overwrite:
            print(f"[{index}/{len(items)}] skip {key} (exists; use --overwrite)")
            continue

        seed = seed_for(args.seed, key)
        print(f"[{index}/{len(items)}] {key}  {width}x{height} -> {out_size[0]}x{out_size[1]}  seed={seed}")
        if args.dry_run:
            print(f"    prompt: {prompt}")
            print(f"    negative: {negative}")
            continue

        started = time.time()
        try:
            best_image = None
            best_score = -1.0
            best_rank = (True, 10_000, 0.0)
            best_seed = seed
            best_parts = 0
            best_cropped = False
            for cand in range(max(1, args.candidates)):
                cand_seed = seed + cand * 100003
                workflow = build_workflow(
                    checkpoint, prompt, negative, cand_seed, steps, cfg_scale, width, height,
                    f"assetgen/{key}", args.lora, args.lora_strength,
                )
                prompt_id = queue_prompt(args.server, workflow)
                image = wait_for_image(args.server, prompt_id, args.timeout)
                raw = fetch_image(args.server, image)
                candidate, parts, cropped = postprocess(raw, alpha, session, out_size)
                score = (
                    clip_alignment(clip_model, clip_proc, candidate, item["subject"], device)
                    if clip_model
                    else 0.0
                )
                if args.candidates > 1:
                    print(
                        f"    candidate {cand + 1}/{args.candidates} seed={cand_seed} "
                        f"clip={score:.3f} objects={parts} cropped={cropped}"
                    )
                # Reject camera-cropped subjects first, then prefer a single big
                # object, and only then break ties by CLIP alignment.
                rank = (cropped, parts, -score)
                if best_image is None or rank < best_rank:
                    best_image, best_score, best_seed = candidate, score, cand_seed
                    best_rank = rank
                    best_parts = parts
                    best_cropped = cropped
            result = best_image
            result.save(target, "PNG", optimize=True)
            elapsed = time.time() - started
            print(f"    saved {target.relative_to(REPO_ROOT)}  ({elapsed:.1f}s)")
            manifest["items"][key] = {
                "file": target.name,
                "category": category,
                "subject": item["subject"],
                "prompt": prompt,
                "negative": negative,
                "seed": best_seed,
                "candidates": args.candidates,
                "clip_alignment": round(best_score, 4) if clip_model else None,
                "objects": best_parts if alpha else None,
                "cropped": best_cropped,
                "steps": steps,
                "cfg": cfg_scale,
                "sampler": "dpmpp_2m/karras",
                "lora": args.lora,
                "lora_strength": args.lora_strength if args.lora else None,
                "gen_size": [width, height],
                "out_size": list(out_size),
                "alpha": alpha,
                "alpha_model": (os.environ.get("ALPHA_MODEL", "isnet-general-use") if alpha else None),
                "checkpoint": checkpoint,
                "model_license": cfg.get("license_note", ""),
                "seconds": round(elapsed, 1),
                "generated_at": datetime.now(timezone.utc).isoformat(),
            }
            write_manifest(manifest_path, manifest)
        except Exception as exc:  # keep going so one bad item does not kill the batch
            failures.append(key)
            print(f"    FAILED: {exc}", file=sys.stderr)

    write_manifest(manifest_path, manifest)
    if not args.no_contact_sheet and not args.dry_run:
        sheet = write_contact_sheet(out_dir, manifest)
        if sheet:
            print(f"contact sheet: {sheet.relative_to(REPO_ROOT)}")
    print(f"\nmanifest: {manifest_path}")
    if failures:
        print(f"failed ({len(failures)}): {', '.join(failures)}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
