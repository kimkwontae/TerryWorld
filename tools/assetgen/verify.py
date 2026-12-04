#!/usr/bin/env python3
"""Verify that every image declared in src/game/assets.ts exists on disk."""
from __future__ import annotations

import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parent.parent
ASSETS_TS = REPO_ROOT / "src" / "game" / "assets.ts"
PUBLIC = REPO_ROOT / "public"


def main() -> int:
    text = ASSETS_TS.read_text(encoding="utf-8")
    paths = re.findall(r"path:\s*'([^']+)'", text)
    missing = []
    for rel in paths:
        if not (PUBLIC / rel).exists():
            missing.append(rel)
    print(f"declared: {len(paths)}  missing: {len(missing)}")
    for rel in missing:
        print(f"  MISSING {rel}")
    return 1 if missing else 0


if __name__ == "__main__":
    raise SystemExit(main())
