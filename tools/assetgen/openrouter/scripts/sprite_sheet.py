#!/usr/bin/env python3
"""Build a horizontal Phaser sprite sheet and JSON metadata from frame PNGs."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from PIL import Image


def build_sheet(
    frames: list[Path],
    out_image: Path,
    out_json: Path,
    name: str,
    frame_size: int = 512,
    fps: int = 4,
) -> dict:
    if not frames:
        raise ValueError("no frames")

    images = []
    for frame in frames:
        image = Image.open(frame).convert("RGBA")
        image.thumbnail((frame_size, frame_size), Image.Resampling.LANCZOS)
        canvas = Image.new("RGBA", (frame_size, frame_size), (0, 0, 0, 0))
        canvas.alpha_composite(
            image,
            ((frame_size - image.width) // 2, (frame_size - image.height) // 2),
        )
        images.append(canvas)

    sheet = Image.new(
        "RGBA",
        (frame_size * len(images), frame_size),
        (0, 0, 0, 0),
    )
    for index, image in enumerate(images):
        sheet.alpha_composite(image, (index * frame_size, 0))

    out_image.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_image, format="PNG", optimize=True)
    metadata = {
        "name": name,
        "image": out_image.name,
        "frameWidth": frame_size,
        "frameHeight": frame_size,
        "frames": [
            {
                "key": f"{name}-{index}",
                "frame": index,
                "x": index * frame_size,
                "y": 0,
                "width": frame_size,
                "height": frame_size,
            }
            for index in range(len(images))
        ],
        "animations": {
            name: {
                "frames": list(range(len(images))),
                "fps": fps,
                "repeat": -1,
            }
        },
        "sources": [str(frame) for frame in frames],
    }
    out_json.parent.mkdir(parents=True, exist_ok=True)
    out_json.write_text(
        json.dumps(metadata, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    return metadata


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Build a Phaser sprite sheet")
    parser.add_argument("--frames", required=True, help="comma-separated PNG paths")
    parser.add_argument("--out", required=True, help="output PNG")
    parser.add_argument("--json", help="output JSON (default: <out>.json)")
    parser.add_argument("--name", default="animation")
    parser.add_argument("--frame-size", type=int, default=512)
    parser.add_argument("--fps", type=int, default=4)
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    out_image = Path(args.out)
    out_json = Path(args.json) if args.json else out_image.with_suffix(".json")
    frames = [Path(part.strip()) for part in args.frames.split(",") if part.strip()]
    metadata = build_sheet(
        frames,
        out_image,
        out_json,
        args.name,
        args.frame_size,
        args.fps,
    )
    print(json.dumps(metadata, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
