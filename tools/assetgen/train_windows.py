#!/usr/bin/env python3
"""Punch transparent window holes into the train-car base sprite.

The generated carriage base has light blue windows. We detect those blobs,
erase them to transparent alpha (so a passenger sprite can be rendered behind
the carriage and only show through the windows), and emit the normalized
window coordinates as a TypeScript layout module for TrainTravelScene.

    python train_windows.py
"""
from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
import scipy.ndimage as ndimage

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parent.parent
DEFAULT_GENERATED = REPO_ROOT / "public" / "assets" / "generated"
DEFAULT_LAYOUT = REPO_ROOT / "src" / "games" / "train-travel" / "trainLayout.ts"


def rel(path: Path) -> str:
    try:
        return str(path.relative_to(REPO_ROOT))
    except ValueError:
        return str(path)


def find_windows(image: Image.Image, min_ratio: float = 0.004, mode: str = "auto") -> list[tuple[int, int, int, int]]:
    if mode in ("auto", "blue"):
        try:
            return find_blue_windows(image, min_ratio)
        except RuntimeError:
            if mode == "blue":
                raise
    return find_alpha_holes(image, min_ratio)


def find_blue_windows(image: Image.Image, min_ratio: float = 0.004) -> list[tuple[int, int, int, int]]:
    alpha = np.asarray(image.getchannel("A"))
    rgb = np.asarray(image.convert("RGB"), dtype=np.float32) / 255.0
    red, green, blue = rgb[..., 0], rgb[..., 1], rgb[..., 2]

    glass = (alpha > 64) & (blue - red > 0.08) & (blue > 0.5) & (green > 0.45)
    if not glass.any():
        raise RuntimeError("no light-blue windows found in the base sprite")

    labels, count = ndimage.label(glass)
    if count == 0:
        raise RuntimeError("no light-blue windows found in the base sprite")

    sizes = np.bincount(labels.ravel())[1:]
    threshold = max(1, int(glass.sum() * min_ratio))
    boxes: list[tuple[int, int, int, int, int]] = []
    for index, size in enumerate(sizes, start=1):
        if size < threshold:
            continue
        ys, xs = np.where(labels == index)
        box_width = int(xs.max() - xs.min() + 1)
        box_height = int(ys.max() - ys.min() + 1)
        # Skip the blue roof band and the thin undercarriage stripe; passenger
        # windows are tall-ish rectangles inside the body.
        if not (30 <= box_width <= 90 and 40 <= box_height <= 110):
            continue
        boxes.append((int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max()), int(size)))

    boxes.sort(key=lambda box: box[0])
    if len(boxes) != 3:
        raise RuntimeError(
            f"expected exactly 3 windows, found {len(boxes)} "
            f"(areas: {[box[4] for box in boxes]})"
        )
    if not boxes[0][4] > threshold * 3:
        raise RuntimeError("detected window blobs look too small; inspect the base sprite")
    return [(x0, y0, x1, y1) for x0, y0, x1, y1, _ in boxes]


def find_alpha_holes(image: Image.Image, min_ratio: float = 0.004) -> list[tuple[int, int, int, int]]:
    """Find transparent holes already enclosed by the carriage body.

    Some SDXL carriages come out with empty (alpha 0) window openings. Those
    are perfect: we only need to record the three largest main windows and
    leave the smaller cab window alone.
    """
    alpha = np.asarray(image.getchannel("A"))
    transparent = alpha < 16
    labels, count = ndimage.label(transparent)
    if count <= 1:
        raise RuntimeError("no enclosed window holes found in the base sprite")

    border_labels = set(labels[0, :]) | set(labels[-1, :]) | set(labels[:, 0]) | set(labels[:, -1])
    sizes = np.bincount(labels.ravel())[1:]
    holes: list[tuple[int, int, int, int, int]] = []
    for index, size in enumerate(sizes, start=1):
        if index in border_labels or size < 100:
            continue
        ys, xs = np.where(labels == index)
        width = int(xs.max() - xs.min() + 1)
        height = int(ys.max() - ys.min() + 1)
        # Passenger windows are tall-ish rectangles, not tiny specks.
        if height < 18 or width < 10:
            continue
        holes.append((int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max()), int(size)))

    holes.sort(key=lambda box: box[4], reverse=True)
    holes = holes[:3]
    holes.sort(key=lambda box: box[0])
    if len(holes) != 3:
        raise RuntimeError(
            f"expected 3 main window holes, found {len(holes)} "
            f"(candidates: {[box[4] for box in holes]})"
        )
    return [(x0, y0, x1, y1) for x0, y0, x1, y1, _ in holes]


SYNTHETIC_WINDOWS = [
    (0.40, 0.44, 0.12, 0.30),
    (0.55, 0.44, 0.12, 0.30),
    (0.70, 0.44, 0.12, 0.30),
]


def synthetic_windows(image: Image.Image) -> tuple[Image.Image, list[tuple[int, int, int, int]]]:
    """Punch three evenly spaced, toddler-sized window holes.

    Generated carriages have tiny painted windows. For gameplay we want a
    bigger opening so a passenger's face is clearly visible, so we erase our
    own rounded rectangles at fixed positions and record them as the layout.
    """
    width, height = image.size
    alpha = np.asarray(image.getchannel("A")).copy()
    scale = 4
    boxes: list[tuple[int, int, int, int]] = []

    for nx, ny, nw, nh in SYNTHETIC_WINDOWS:
        x0 = int((nx - nw / 2) * width)
        x1 = int((nx + nw / 2) * width)
        y0 = int((ny - nh / 2) * height)
        y1 = int((ny + nh / 2) * height)
        w = x1 - x0
        h = y1 - y0
        mask = Image.new("L", (w * scale, h * scale), 0)
        draw = ImageDraw.Draw(mask)
        draw.rounded_rectangle(
            (0, 0, w * scale - 1, h * scale - 1),
            radius=int(min(w, h) * scale * 0.3),
            fill=255,
        )
        mask = mask.resize((w, h), Image.LANCZOS)
        cut = 255 - np.asarray(mask)
        alpha[y0:y1, x0:x1] = np.minimum(alpha[y0:y1, x0:x1], cut)
        boxes.append((x0, y0, x1 - 1, y1 - 1))

    out = image.copy()
    out.putalpha(Image.fromarray(alpha))
    return out, boxes


def neutralize_yellow_body(image: Image.Image) -> Image.Image:
    """Turn a yellow carriage body into neutral gray so recolor.py can tint it.

    The roof (blue), windows (transparent), and undercarriage (dark) are left
    untouched, so only the body shell becomes part of the recolor mask.
    """
    rgb = np.asarray(image.convert("RGB"), dtype=np.float32) / 255.0
    alpha = np.asarray(image.getchannel("A"))
    red, green, blue = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    yellow = (
        (alpha > 16)
        & (red > 0.35)
        & (red - blue > 0.10)
        & (green - blue > 0.05)
    )
    yellow = ndimage.binary_dilation(yellow, iterations=1)
    value = rgb.max(axis=-1)
    out = rgb.copy()
    out[yellow] = value[yellow][..., None]
    result = np.dstack([out, alpha / 255.0])
    return Image.fromarray((np.clip(result, 0.0, 1.0) * 255.0).round().astype(np.uint8), "RGBA")


def punch_windows(image: Image.Image, boxes: list[tuple[int, int, int, int]]) -> Image.Image:
    alpha = np.asarray(image.getchannel("A")).copy()
    rgb = np.asarray(image.convert("RGB"), dtype=np.float32) / 255.0
    red, blue = rgb[..., 0], rgb[..., 2]

    for x0, y0, x1, y1 in boxes:
        # Erase every bluish pixel inside the box plus a 2px anti-alias margin.
        region = np.zeros_like(alpha, dtype=bool)
        region[y0 : y1 + 1, x0 : x1 + 1] = True
        bluish = (blue - red > 0.04) & (alpha > 16)
        erase = region & bluish
        erase = ndimage.binary_dilation(erase, iterations=2)
        alpha[erase] = 0

    out = image.copy()
    out.putalpha(Image.fromarray(alpha))
    return out


def write_layout(boxes: list[tuple[int, int, int, int]], size: tuple[int, int], path: Path) -> None:
    width, height = size
    rows = []
    for x0, y0, x1, y1 in boxes:
        nx = ((x0 + x1) / 2) / width
        ny = ((y0 + y1) / 2) / height
        nw = (x1 - x0 + 1) / width
        nh = (y1 - y0 + 1) / height
        rows.append(f"  {{ nx: {nx:.4f}, ny: {ny:.4f}, nw: {nw:.4f}, nh: {nh:.4f} }},")

    content = f"""// Generated by tools/assetgen/train_windows.py - do not edit by hand.
// Normalized window centers/sizes measured on the {width}x{height} carriage sprite.
export interface TrainCarWindow {{
  nx: number;
  ny: number;
  nw: number;
  nh: number;
}}

export const TRAIN_CAR_DISPLAY = {{ width: 280, height: 152 }} as const;
export const TRAIN_CAR_LEFTS = [-780, -584, -388, -192] as const;
export const TRAIN_CAR_KEYS = [
  'train-car-yellow',
  'train-car-pink',
  'train-car-green',
  'train-car-blue',
] as const;

export const TRAIN_CAR_WINDOWS: TrainCarWindow[] = [
{chr(10).join(rows)}
];
"""
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")


def main() -> int:
    ap = argparse.ArgumentParser(description="Punch window holes into the train-car base sprite.")
    ap.add_argument("--base", default=str(DEFAULT_GENERATED / "train-car-base.png"))
    ap.add_argument("--layout", default=str(DEFAULT_LAYOUT))
    ap.add_argument("--mode", choices=["auto", "blue", "holes", "synthetic"], default="auto")
    ap.add_argument("--source", help="optional sprite to neutralize (yellow body -> gray) before processing")
    ap.add_argument("--sheet", action="store_true")
    args = ap.parse_args()

    base_path = Path(args.base).expanduser()
    if not base_path.is_absolute():
        base_path = REPO_ROOT / base_path
    if not base_path.exists() and not args.source:
        raise SystemExit(f"train-car base not found: {base_path}")

    if args.source:
        source_path = Path(args.source).expanduser()
        if not source_path.is_absolute():
            source_path = REPO_ROOT / source_path
        image = neutralize_yellow_body(Image.open(source_path).convert("RGBA"))
        image.save(base_path, "PNG", optimize=True)
        print(f"source   : {rel(source_path)} (yellow body neutralized)")
    else:
        image = Image.open(base_path).convert("RGBA")

    if args.mode == "synthetic":
        image, boxes = synthetic_windows(image)
    else:
        boxes = find_windows(image, mode=args.mode)
    print(f"windows : {len(boxes)}")
    for index, (x0, y0, x1, y1) in enumerate(boxes, 1):
        print(f"  {index}: x={x0}..{x1} y={y0}..{y1} ({x1 - x0 + 1}x{y1 - y0 + 1})")

    punched = image if args.mode == "synthetic" else punch_windows(image, boxes)
    punched.save(base_path, "PNG", optimize=True)
    print(f"punched : {rel(base_path)}")

    layout_path = Path(args.layout).expanduser()
    if not layout_path.is_absolute():
        layout_path = REPO_ROOT / layout_path
    write_layout(boxes, image.size, layout_path)
    print(f"layout  : {rel(layout_path)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
