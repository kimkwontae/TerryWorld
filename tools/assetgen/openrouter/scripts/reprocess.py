#!/usr/bin/env python3
"""Re-run local post-processing from raw API images (no API cost)."""
from __future__ import annotations

import json
from pathlib import Path

from PIL import Image

from postprocess import contact_sheet, normalize_background, normalize_sprite

ROOT = Path(__file__).resolve().parents[1]
REPO = Path(__file__).resolve().parents[4]
ASSETS = ROOT / "data" / "assets.animal-farm.json"
STYLE = ROOT / "config" / "style.json"
OUT = REPO / "public" / "assets" / "generated-openrouter" / "animal-farm"


def main() -> int:
    data = json.loads(ASSETS.read_text(encoding="utf-8"))
    style = json.loads(STYLE.read_text(encoding="utf-8"))
    (OUT / "base").mkdir(parents=True, exist_ok=True)
    (OUT / "review").mkdir(parents=True, exist_ok=True)
    done = 0
    for item in data["items"]:
        raw = OUT / "raw" / f"{item['key']}.png"
        if not raw.exists():
            continue
        image = Image.open(raw)
        if item["category"] == "background":
            bg = style["background"]
            processed = normalize_background(image, int(bg["width"]), int(bg["height"]))
        else:
            processed = normalize_sprite(image, int(item.get("size", 512)))
        group = "review" if item.get("output") == "review" else "base"
        target = OUT / group / f"{item['key']}.png"
        processed.save(target, format="PNG", optimize=True)
        done += 1
        print("reprocessed", target.relative_to(REPO))
    contact_sheet(
        sorted((OUT / "base").glob("*.png")) + sorted((OUT / "review").glob("*.png")),
        OUT / "_contact-sheet.png",
        columns=5,
    )
    print("count", done)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
