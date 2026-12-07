#!/usr/bin/env python3
"""Re-run local post-processing from raw API images (no API cost)."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from PIL import Image

from postprocess import contact_sheet, normalize_background, normalize_sprite

ROOT = Path(__file__).resolve().parents[1]
REPO = Path(__file__).resolve().parents[4]
STYLE = ROOT / "config" / "style.json"


def main() -> int:
    parser = argparse.ArgumentParser(description="Reprocess raw OpenRouter images")
    parser.add_argument("--game", default="animal-farm")
    args = parser.parse_args()

    assets = ROOT / "data" / f"assets.{args.game}.json"
    data = json.loads(assets.read_text(encoding="utf-8"))
    style = json.loads(STYLE.read_text(encoding="utf-8"))
    out = REPO / "public" / "assets" / "generated-openrouter" / args.game
    (out / "base").mkdir(parents=True, exist_ok=True)
    (out / "review").mkdir(parents=True, exist_ok=True)
    done = 0
    for item in data["items"]:
        raw = out / "raw" / f"{item['key']}.png"
        if not raw.exists():
            continue
        image = Image.open(raw)
        if item["category"] == "background":
            bg = style["background"]
            processed = normalize_background(image, int(bg["width"]), int(bg["height"]))
        else:
            processed = normalize_sprite(
                image,
                int(item.get("size", 512)),
                global_key=bool(item.get("global_key")),
                key_shadow=bool(item.get("key_shadow")),
                top_key=float(item.get("top_key") or 0.0),
                aspect=item.get("aspect"),
            )
        group = "review" if item.get("output") == "review" else "base"
        target = out / group / f"{item['key']}.png"
        processed.save(target, format="PNG", optimize=True)
        done += 1
        print("reprocessed", target.relative_to(REPO))
    contact_sheet(
        sorted((out / "base").glob("*.png")) + sorted((out / "review").glob("*.png")),
        out / "_contact-sheet.png",
        columns=5,
    )
    print("count", done)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
