#!/usr/bin/env python3
"""Local post-processing for OpenRouter sprites.

Chroma-key cutout, trim/pad, square normalization, background resizing and
contact sheets. No paid API calls happen here.
"""
from __future__ import annotations

import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

CUT_FILL = (1, 2, 3)


def remove_flat_background(
    image: Image.Image,
    global_key: bool = False,
    key_shadow: bool = False,
    top_key: float = 0.0,
) -> Image.Image:
    """Remove a flat connected background (magenta/white) from an RGBA image.

    ``global_key`` also removes every magenta pixel, even when a model draws a
    magenta disc that the corner flood fill cannot reach because white corners
    enclose it. Use it only for objects that contain no magenta/pink details.
    ``key_shadow`` removes only the dark maroon shadow the model paints on the
    chroma field; it is safe for pink objects because it targets dark values.
    ``top_key`` applies the broad magenta key only to the top fraction of the
    image (for chroma stains trapped in a stem or leaf cluster).
    """
    image = image.convert("RGBA")
    alpha = image.getchannel("A")
    if alpha.getextrema()[0] < 250:
        return image

    rgb = image.convert("RGB")
    width, height = rgb.size
    flood = rgb.copy()
    seeds = [
        (0, 0),
        (width - 1, 0),
        (0, height - 1),
        (width - 1, height - 1),
        (width // 2, 0),
        (width // 2, height - 1),
        (0, height // 2),
        (width - 1, height // 2),
    ]
    for seed in seeds:
        try:
            ImageDraw.floodfill(flood, seed, CUT_FILL, thresh=42)
        except Exception:
            pass

    data = np.asarray(flood)
    background = np.all(data == np.array(CUT_FILL, dtype=np.uint8), axis=2)
    alpha_data = np.array(alpha)
    alpha_data[background] = 0

    rgb_data = np.asarray(rgb).astype(np.int16)
    red = rgb_data[:, :, 0]
    green = rgb_data[:, :, 1]
    blue = rgb_data[:, :, 2]
    if global_key or key_shadow:
        # Soft chroma shadows fade to dark maroon on the magenta field. They
        # are darker than the key colour, so remove them separately.
        key_shadow_mask = (
            (red > 85)
            & (green < 60)
            & (blue > 45)
            & ((red - green) > 55)
            & ((blue - green) > 20)
        )
        alpha_data[key_shadow_mask] = 0
    if global_key:
        # Models sometimes paint a magenta backdrop disc with white corners.
        # The corner flood fill stops at the disc, so erase magenta by colour.
        key_magenta = (
            (red > 160)
            & (green < 130)
            & (blue > 90)
            & ((red - green) > 90)
            & ((blue - green) > 40)
        )
        alpha_data[key_magenta] = 0

    if top_key:
        # Remove saturated magenta only in the upper region, so a stem stain
        # can be cleared without touching purple fruit lower down.
        limit = max(1, int(alpha_data.shape[0] * top_key))
        top_red = red[:limit]
        top_green = green[:limit]
        top_blue = blue[:limit]
        broad = (
            (top_red > 140)
            & (top_green < 110)
            & (top_blue > 110)
            & ((top_red - top_green) > 80)
            & ((top_blue - top_green) > 50)
        )
        region = alpha_data[:limit]
        region[broad] = 0

    # Enclosed gaps (inside a curled tail, between legs) keep pure chroma even
    # though the border flood fill cannot reach them. The default key stays
    # near-pure so pink dresses and purple fruit survive; items with warm fur
    # can opt into the broader global key above.
    pure_key = (red > 230) & (green < 50) & (blue > 230)
    alpha_data[pure_key] = 0

    # Keep only the main object. Isolated magenta splotches are removed here.
    mask = alpha_data > 0
    labels, count = ndimage.label(mask)
    if count > 0:
        sizes = np.bincount(labels.ravel())
        sizes[0] = 0
        keep = int(np.argmax(sizes))
        alpha_data[labels != keep] = 0
        mask = labels == keep

    # Remove hot-pink key pixels only in a thin band around the silhouette.
    # This removes a magenta outline/wireframe without punching holes in pink
    # character skin (pig, cow muzzle), which lives in the object interior.
    rgb_data = np.asarray(rgb)
    red = rgb_data[:, :, 0].astype(np.int16)
    green = rgb_data[:, :, 1].astype(np.int16)
    blue = rgb_data[:, :, 2].astype(np.int16)
    key_magenta = (
        (red > 185)
        & (blue > 140)
        & (green < 150)
        & ((red - blue) > -20)
        & ((red - blue) < 140)
    )
    interior = ndimage.binary_erosion(mask, iterations=6)
    alpha_data[key_magenta & ~interior] = 0

    image.putalpha(Image.fromarray(alpha_data))
    return image


def normalize_sprite(
    image: Image.Image,
    size: int = 512,
    global_key: bool = False,
    key_shadow: bool = False,
    top_key: float = 0.0,
    aspect: float | None = None,
) -> Image.Image:
    image = remove_flat_background(
        image,
        global_key=global_key,
        key_shadow=key_shadow,
        top_key=top_key,
    )
    alpha = image.getchannel("A")

    # Erode one pixel to remove the chroma-key fringe, then soften it.
    if alpha.getextrema()[0] < 255:
        image.putalpha(alpha.filter(ImageFilter.MinFilter(3)))

    alpha = image.getchannel("A")
    bbox = alpha.getbbox()
    if bbox:
        image = image.crop(bbox)

    width, height = image.size
    if aspect:
        # Fit the cropped object into a fixed aspect canvas so the game can
        # scale the texture uniformly (e.g. train carriages at 280x152).
        margin = max(8, int(round(max(width, height) * 0.06)))
        box_w = width + margin * 2
        box_h = height + margin * 2
        if box_w / box_h > aspect:
            box_h = int(round(box_w / aspect))
        else:
            box_w = int(round(box_h * aspect))
        box_w = max(box_w, width)
        box_h = max(box_h, height)
        canvas = Image.new("RGBA", (box_w, box_h), (0, 0, 0, 0))
        canvas.alpha_composite(
            image,
            ((box_w - width) // 2, (box_h - height) // 2),
        )
        out_height = max(1, int(round(size / aspect)))
        return canvas.resize((size, out_height), Image.Resampling.LANCZOS)

    side = max(width, height)
    margin = max(8, int(round(side * 0.06)))
    canvas = Image.new("RGBA", (side + margin * 2, side + margin * 2), (0, 0, 0, 0))
    canvas.alpha_composite(
        image,
        ((canvas.width - width) // 2, (canvas.height - height) // 2),
    )
    return canvas.resize((size, size), Image.Resampling.LANCZOS)


def normalize_background(
    image: Image.Image,
    width: int,
    height: int,
) -> Image.Image:
    image = image.convert("RGB")
    source_ratio = image.width / image.height
    target_ratio = width / height
    if source_ratio > target_ratio:
        new_width = int(image.height * target_ratio)
        left = (image.width - new_width) // 2
        image = image.crop((left, 0, left + new_width, image.height))
    else:
        new_height = int(image.width / target_ratio)
        top = (image.height - new_height) // 2
        image = image.crop((0, top, image.width, top + new_height))
    return image.resize((width, height), Image.Resampling.LANCZOS)


def contact_sheet(
    paths: list[Path],
    out_path: Path,
    columns: int = 5,
    tile: int = 220,
) -> Path | None:
    paths = [path for path in paths if path.exists()]
    if not paths:
        return None

    rows = math.ceil(len(paths) / columns)
    label_height = 24
    sheet = Image.new(
        "RGB",
        (columns * tile, rows * (tile + label_height)),
        (30, 41, 59),
    )
    draw = ImageDraw.Draw(sheet)

    checker = Image.new("RGBA", (tile, tile), (255, 255, 255, 255))
    checker_draw = ImageDraw.Draw(checker)
    for y in range(0, tile, 20):
        for x in range(0, tile, 20):
            if (x // 20 + y // 20) % 2 == 0:
                checker_draw.rectangle(
                    (x, y, x + 19, y + 19),
                    fill=(226, 232, 240, 255),
                )

    for index, path in enumerate(paths):
        sprite = Image.open(path).convert("RGBA")
        sprite.thumbnail((tile - 18, tile - 18), Image.Resampling.LANCZOS)
        x = (index % columns) * tile
        y = (index // columns) * (tile + label_height)
        sheet.paste(checker, (x, y))
        sheet.paste(
            sprite,
            (x + (tile - sprite.width) // 2, y + (tile - sprite.height) // 2),
            sprite,
        )
        draw.text((x + 7, y + tile + 4), path.stem, fill=(226, 232, 240))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path, format="PNG", optimize=True)
    return out_path
