#!/usr/bin/env python3
"""Promote reviewed drafts from public/assets/generated into the game assets.

Originals are backed up under public/assets/_backup/<timestamp>/ before being
overwritten, so every promotion can be undone.

    ./tools/assetgen/promote.sh --dry-run
    ./tools/assetgen/promote.sh --only 'animal-*'
    ./tools/assetgen/promote.sh            # everything present in generated/
"""
from __future__ import annotations

import argparse
import fnmatch
import json
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parent.parent
DEFAULT_SRC = REPO_ROOT / "public" / "assets" / "generated"
DEFAULT_DST = REPO_ROOT / "public" / "assets" / "fluent"
DEFAULT_MAP = HERE / "map.json"


def load_json(path: Path) -> dict:
    with path.open(encoding="utf-8") as fh:
        return json.load(fh)


def main() -> int:
    ap = argparse.ArgumentParser(description="Promote generated assets into the game.")
    ap.add_argument("--from", dest="src", default=str(DEFAULT_SRC))
    ap.add_argument("--to", dest="dst", default=str(DEFAULT_DST))
    ap.add_argument("--only", help="comma-separated keys or glob patterns")
    ap.add_argument("--map", default=str(DEFAULT_MAP), help="special-case target/skip mapping")
    ap.add_argument("--allow-new", action="store_true", help="also copy files with no existing target")
    ap.add_argument("--no-backup", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    src = Path(args.src).expanduser().resolve()
    dst = Path(args.dst).expanduser().resolve()
    if not src.is_dir():
        print(f"source not found: {src}", file=sys.stderr)
        return 2
    if not dst.is_dir():
        print(f"destination not found: {dst}", file=sys.stderr)
        return 2

    special = {"targets": {}, "skip": []}
    map_path = Path(args.map).expanduser()
    if map_path.exists():
        special = load_json(map_path)

    patterns = [p.strip() for p in args.only.split(",")] if args.only else None
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    backup_dir = REPO_ROOT / "public" / "assets" / "_backup" / f"promote-{stamp}"
    assets_root = REPO_ROOT / "public" / "assets"

    promoted, skipped, blocked = [], [], []
    for path in sorted(src.glob("*.png")):
        if path.name.startswith("_"):
            continue
        key = path.stem
        if patterns and not any(fnmatch.fnmatch(key, pat) for pat in patterns):
            continue
        if key in special.get("skip", []):
            blocked.append((key, "runtime-generated/hand-authored"))
            continue
        if key in special.get("targets", {}):
            target = REPO_ROOT / special["targets"][key]
        else:
            target = dst / path.name
        if not target.exists() and not args.allow_new:
            skipped.append((key, "no target"))
            continue
        if args.dry_run:
            print(f"would promote {key} -> {target.relative_to(REPO_ROOT)}")
            promoted.append(key)
            continue
        if target.exists() and not args.no_backup:
            backup_path = backup_dir / target.relative_to(assets_root)
            backup_path.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(target, backup_path)
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(path, target)
        promoted.append(key)

    if not args.dry_run and promoted and not args.no_backup:
        print(f"backup: {backup_dir.relative_to(REPO_ROOT)}")
    print(f"promoted: {len(promoted)}")
    if blocked:
        print(f"skipped (protected): {', '.join(k for k, _ in blocked)}")
    if skipped:
        print(f"skipped (no target, use --allow-new): {', '.join(k for k, _ in skipped)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
