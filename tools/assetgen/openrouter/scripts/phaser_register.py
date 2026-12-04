#!/usr/bin/env python3
"""Report how generated assets map onto the Phaser asset manifest.

This script never edits game source files. It validates keys/paths and writes
a registration report for a human/agent to apply after the art review.
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[4]
OPENROUTER_ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = OPENROUTER_ROOT / "data"
ASSETS_TS = REPO_ROOT / "src" / "game" / "assets.ts"


def parse_phaser_keys() -> set[str]:
    if not ASSETS_TS.exists():
        return set()
    text = ASSETS_TS.read_text(encoding="utf-8")
    return set(re.findall(r"key:\s*'([^']+)'", text))


def main() -> int:
    parser = argparse.ArgumentParser(description="Build a Phaser registration report")
    parser.add_argument(
        "--assets",
        default=str(DATA_DIR / "assets.animal-farm.json"),
    )
    parser.add_argument(
        "--generated-root",
        default=str(REPO_ROOT / "public" / "assets" / "generated-openrouter" / "animal-farm"),
    )
    parser.add_argument(
        "--out",
        default=str(DATA_DIR / "phaser-registration.animal-farm.json"),
    )
    args = parser.parse_args()

    assets_path = Path(args.assets)
    generated_root = Path(args.generated_root)
    data = json.loads(assets_path.read_text(encoding="utf-8"))
    phaser_keys = parse_phaser_keys()

    rows = []
    new_keys = []
    missing_generated = []
    for item in data["items"]:
        key = item["key"]
        group = "review" if item.get("output") == "review" else "base"
        generated = generated_root / group / f"{key}.png"
        target = item.get("target")
        target_path = (REPO_ROOT / target) if target else None
        phaser_path = None
        if target and target.startswith("public/"):
            phaser_path = target[len("public/"):]
        exists = generated.exists()
        if not exists:
            missing_generated.append(key)
        row = {
            "key": key,
            "category": item["category"],
            "generated": str(generated.relative_to(REPO_ROOT)),
            "generatedExists": exists,
            "target": target,
            "targetExists": bool(target_path and target_path.exists()),
            "phaserKey": key in phaser_keys,
            "phaserPath": phaser_path,
            "reviewOnly": not item.get("promote", False),
            "status": (
                "review" if not item.get("promote", False)
                else "ready" if exists and key in phaser_keys
                else "new-key" if exists
                else "missing"
            ),
        }
        rows.append(row)
        if item.get("promote") and key not in phaser_keys:
            new_keys.append(
                f"  {{ key: '{key}', path: '{phaser_path}' }},"
            )

    report = {
        "game": data["game"],
        "assetsTs": str(ASSETS_TS.relative_to(REPO_ROOT)),
        "phaserKeyCount": len(phaser_keys),
        "items": rows,
        "missingGenerated": missing_generated,
        "newPhaserEntries": new_keys,
        "promotionCommand": (
            "python tools/assetgen/promote.py "
            "--from public/assets/generated-openrouter/animal-farm/base"
        ),
    }
    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(
        json.dumps(report, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
