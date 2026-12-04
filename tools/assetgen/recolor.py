#!/usr/bin/env python3
"""Recolor one generated base sprite into a consistent family of colors.

The base sprite must have a plain light gray/white body (see spec.json
`car-base` / `train-car-base`). Everything that is dark (rubber bumper ring,
seat, wheels, undercarriage) or saturated (windows) is preserved; only the
neutral body pixels are tinted, keeping the original shading.

    python recolor.py --kind car
    python recolor.py --kind train --base public/assets/generated/train-car-base.png
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parent.parent
DEFAULT_GENERATED = REPO_ROOT / "public" / "assets" / "generated"

CAR_COLORS = {
    "black": 0x2F3437,
    "blue": 0x3AA0E8,
    "green": 0x46C46A,
    "red": 0xE8453C,
    "silver": 0xC9D1D9,
}

TRAIN_COLORS = {
    "yellow": 0xF2B93C,
    "pink": 0xEF7FB2,
    "green": 0x57C77B,
    "blue": 0x4B9FE8,
}


def rel(path: Path) -> str:
    try:
        return str(path.relative_to(REPO_ROOT))
    except ValueError:
        return str(path)


def hsv_arrays(image: Image.Image) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    rgb = np.asarray(image.convert("RGB"), dtype=np.float32) / 255.0
    maximum = rgb.max(axis=-1)
    minimum = rgb.min(axis=-1)
    saturation = (maximum - minimum) / np.maximum(maximum, 1e-6)
    return maximum, saturation, rgb


def body_mask(image: Image.Image, mode: str = "neutral") -> np.ndarray:
    """Pixels that belong to the painted body shell.

    neutral   : light gray/white body (recolor.py base sprites)
    saturated : an already-colored body (blue/red toy car); keeps black trim out
    """
    import scipy.ndimage as ndimage

    alpha = np.asarray(image.getchannel("A"))
    value, saturation, _ = hsv_arrays(image)
    if mode == "saturated":
        candidate = (alpha > 16) & (saturation > 0.16) & (value > 0.22)
    else:
        candidate = (alpha > 16) & (saturation < 0.22) & (value > 0.45)
    if not candidate.any():
        raise RuntimeError("No neutral body pixels found in the base sprite")

    labels, count = ndimage.label(candidate)
    if count == 0:
        return candidate
    sizes = np.bincount(labels.ravel())[1:]
    keep = np.zeros_like(candidate)
    # Keep every sizeable neutral region (shell, cabin, roof), drop tiny shine
    # patches on the black seat/wheels.
    for index, size in enumerate(sizes, start=1):
        if size >= sizes.max() * 0.1:
            keep |= labels == index
    return keep


def mix(hex_color: int) -> np.ndarray:
    return np.array(
        [(hex_color >> 16 & 0xFF) / 255.0, (hex_color >> 8 & 0xFF) / 255.0, (hex_color & 0xFF) / 255.0],
        dtype=np.float32,
    )


def recolor(image: Image.Image, hex_color: int, mask: np.ndarray) -> Image.Image:
    value, _, rgb = hsv_arrays(image)
    alpha = np.asarray(image.getchannel("A")).copy()
    target = mix(hex_color)

    median = float(np.median(value[mask]))
    if median <= 0.001:
        median = 0.85

    shade = np.clip(value / median, 0.0, 1.35)[..., None]
    tinted = np.clip(target[None, None, :] * shade, 0.0, 1.0)
    # Keep a little plastic gloss: the brightest pixels drift toward white.
    specular = np.clip((value - 0.86) / 0.14, 0.0, 1.0)[..., None] * 0.4
    tinted = tinted * (1.0 - specular) + specular

    out = rgb.copy()
    out[mask] = tinted[mask]

    result = np.dstack([out, alpha / 255.0])
    result[..., :3] = np.clip(result[..., :3], 0.0, 1.0)
    return Image.fromarray((result * 255.0).round().astype(np.uint8), "RGBA")


def contact_sheet(items: list[tuple[str, Image.Image]], out_path: Path, cell: int = 220) -> None:
    rows = (len(items) + 1) // 2
    sheet = Image.new("RGB", (2 * cell, rows * cell), (245, 245, 245))
    draw = ImageDraw.Draw(sheet)
    for index, (label, img) in enumerate(items):
        thumb = img.copy()
        thumb.thumbnail((cell - 16, cell - 16), Image.LANCZOS)
        x = (index % 2) * cell + (cell - thumb.width) // 2
        y = (index // 2) * cell + (cell - thumb.height) // 2
        bg = Image.new("RGB", thumb.size, (255, 255, 255))
        bg.paste(thumb, mask=thumb.split()[3])
        sheet.paste(bg, (x, y))
        draw.text(((index % 2) * cell + 8, (index // 2) * cell + cell - 18), label, fill=(0, 0, 0))
    sheet.save(out_path)


def main() -> int:
    ap = argparse.ArgumentParser(description="Recolor a generated base sprite into a color family.")
    ap.add_argument("--kind", choices=["car", "train"], required=True)
    ap.add_argument("--base", help="base sprite path (default: generated/<prefix>-base.png)")
    ap.add_argument("--prefix", help="output name prefix (default: car / train-car)")
    ap.add_argument("--out", default=str(DEFAULT_GENERATED))
    ap.add_argument("--colors", help="comma-separated name=hex list (default: built-in palette)")
    ap.add_argument("--body-mode", choices=["neutral", "saturated"], default="neutral")
    ap.add_argument("--sheet", action="store_true")
    args = ap.parse_args()

    prefix = args.prefix or ("car" if args.kind == "car" else "train-car")

    out_dir = Path(args.out).expanduser()
    if not out_dir.is_absolute():
        out_dir = REPO_ROOT / out_dir
    out_dir.mkdir(parents=True, exist_ok=True)

    base_path = (
        Path(args.base).expanduser()
        if args.base
        else out_dir / f"{prefix}-base.png"
    )
    if not base_path.is_absolute():
        base_path = REPO_ROOT / base_path
    if not base_path.exists():
        raise SystemExit(f"base sprite not found: {base_path}")

    base = Image.open(base_path).convert("RGBA")
    mask = body_mask(base, args.body_mode)
    coverage = mask.sum() / max(1, (np.asarray(base.getchannel("A")) > 16).sum())
    print(f"base     : {rel(base_path)}  {base.size[0]}x{base.size[1]}")
    print(f"body mask: {coverage * 100:.1f}% of visible pixels")

    if args.colors:
        palette = {}
        for entry in args.colors.split(","):
            name, _, value = entry.partition("=")
            palette[name.strip()] = int(value.strip(), 0)
    else:
        palette = CAR_COLORS if args.kind == "car" else TRAIN_COLORS

    previews: list[tuple[str, Image.Image]] = []
    for name, hex_color in palette.items():
        result = recolor(base, hex_color, mask)
        target = out_dir / f"{prefix}-{name}.png"
        result.save(target, "PNG", optimize=True)
        previews.append((f"{prefix}-{name}", result))
        print(f"saved    : {rel(target)}")

    if args.sheet:
        sheet_path = out_dir / f"_{prefix}-recolors.png"
        contact_sheet(previews, sheet_path)
        print(f"sheet    : {rel(sheet_path)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
