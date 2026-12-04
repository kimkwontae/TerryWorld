#!/usr/bin/env python3
"""Local-only self test for cutout, normalization and sprite sheets."""
from __future__ import annotations

import tempfile
from pathlib import Path

from PIL import Image, ImageDraw

from postprocess import normalize_sprite
from sprite_sheet import build_sheet


def main() -> int:
    temp = Path(tempfile.mkdtemp(prefix="terry-openrouter-"))
    source = temp / "source.png"
    image = Image.new("RGB", (1024, 1024), (255, 0, 255))
    draw = ImageDraw.Draw(image)
    draw.ellipse((280, 220, 744, 800), fill=(220, 40, 40), outline=(80, 10, 10), width=8)
    image.save(source)

    sprite = normalize_sprite(Image.open(source), 512)
    sprite_path = temp / "sprite.png"
    sprite.save(sprite_path)
    alpha = sprite.getchannel("A")
    corners = [
        alpha.getpixel((0, 0)),
        alpha.getpixel((511, 0)),
        alpha.getpixel((0, 511)),
        alpha.getpixel((511, 511)),
    ]
    center = alpha.getpixel((256, 256))
    assert sprite.size == (512, 512), sprite.size
    assert max(corners) == 0, corners
    assert center > 0, center

    sheet = build_sheet(
        [sprite_path, sprite_path],
        temp / "sheet.png",
        temp / "sheet.json",
        "cow",
        frame_size=512,
    )
    assert sheet["frameWidth"] == 512
    assert len(sheet["frames"]) == 2
    assert (temp / "sheet.png").exists()

    print("PASS postprocess: 512x512 RGBA, transparent corners, opaque center")
    print("PASS sprite_sheet: 2 frames, metadata written")
    print(f"artifacts: {temp}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
