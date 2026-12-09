#!/usr/bin/env python3
"""Promote reviewed GLB assets into public/assets/3d (2D pipeline stays separate).

Draft layout:
    tools/assetgen3d/out/<game>/manifest.json
    tools/assetgen3d/out/<game>/*.glb

Promotion:
    python tools/assetgen3d/promote3d.py --game aquarium --dry-run
    python tools/assetgen3d/promote3d.py --game aquarium
"""
from __future__ import annotations

import argparse
import json
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parent.parent
sys.path.insert(0, str(HERE))
from validate_glb import validate_file  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description="Promote reviewed 3D GLB assets")
    parser.add_argument("--game", required=True, help="aquarium | bumper | train ...")
    parser.add_argument("--from", dest="src", default=str(HERE / "out"))
    parser.add_argument("--to", dest="dst", default=str(REPO_ROOT / "public" / "assets" / "3d"))
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    source = Path(args.src).expanduser().resolve() / args.game
    target = Path(args.dst).expanduser().resolve() / args.game
    manifest_path = source / "manifest.json"
    if not manifest_path.exists():
        print(f"manifest not found: {manifest_path}", file=sys.stderr)
        return 2

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    errors: list[str] = []
    for key, entry in manifest.get("models", {}).items():
        if not entry.get("file"):
            errors.append(f"{key}: missing file")
            continue
        if not entry.get("license") and not manifest.get("license"):
            errors.append(f"{key}: missing license")
        file_path = source / entry["file"]
        if not file_path.exists():
            errors.append(f"{key}: {file_path.name} not found")
            continue
        errors.extend(validate_file(file_path, entry.get("triangles")))

    if errors:
        print("FAILED", file=sys.stderr)
        for error in errors:
            print(" -", error, file=sys.stderr)
        return 1

    if args.dry_run:
        print(f"would promote {len(manifest.get('models', {}))} models")
        print(f"  {source} -> {target}")
        return 0

    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    backup = REPO_ROOT / "public" / "assets" / "3d" / "_backup" / f"{args.game}-{stamp}"
    target.mkdir(parents=True, exist_ok=True)
    backup.mkdir(parents=True, exist_ok=True)

    for key, entry in manifest.get("models", {}).items():
        file_name = entry["file"]
        destination = target / file_name
        if destination.exists():
            shutil.copy2(destination, backup / file_name)
        shutil.copy2(source / file_name, destination)
        print(f"promoted {file_name}")

    destination_manifest = target / "manifest.json"
    if destination_manifest.exists():
        shutil.copy2(destination_manifest, backup / "manifest.json")
    shutil.copy2(manifest_path, destination_manifest)
    print(f"backup: {backup}")
    print(f"manifest: {destination_manifest}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
