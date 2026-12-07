#!/usr/bin/env python3
"""Animal farm OpenRouter asset generation (validation stage).

Reads config/models.json, config/style.json and data/assets.animal-farm.json,
generates images, cuts them out, normalizes sizes and writes a review sheet.

Nothing is promoted into the running game automatically.
"""
from __future__ import annotations

import argparse
import base64
import fnmatch
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

from PIL import Image

from openrouter_api import (
    DailyCapExceeded,
    ModelCatalog,
    OpenRouterClient,
    OpenRouterError,
    load_api_key,
)
from postprocess import contact_sheet, normalize_background, normalize_sprite

MIN_REFERENCE_SIDE = 256

OPENROUTER_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = Path(__file__).resolve().parents[4]
CONFIG_DIR = OPENROUTER_ROOT / "config"
DATA_DIR = OPENROUTER_ROOT / "data"
REFERENCE_DIR = OPENROUTER_ROOT / "references" / "characters"


def load_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def data_url(path: Path) -> str:
    return (
        "data:image/png;base64,"
        + base64.b64encode(path.read_bytes()).decode("ascii")
    )


def build_prompt(
    item: dict,
    style: dict,
    reference_name: str | None,
    transparent: bool,
) -> str:
    if item["category"] == "background":
        background = style["background"]
        pieces = [item["subject"], background["global"]]
        pieces.append("wide 16:9 composition, empty center, no characters")
        return ", ".join(pieces)

    category = style["categories"].get(item["category"], "")
    rule = style["background_rule"]
    # Use a solid key background for every sprite. Some fallback models draw a
    # fake checkerboard when asked for "transparent"; a solid magenta key is
    # removed reliably by the local cutout, and Seedream's transparent API
    # parameter still works on top of it.
    background = (
        "isolated on a solid pure magenta #FF00FF background, "
        "flat chroma key background, no gradient, no shadow"
    )
    pieces = [item["subject"], style["global"], category, rule, background]
    if reference_name:
        pieces.insert(
            1,
            item.get(
                "reference_instruction",
                "Use the attached reference image as the design guide. Keep the same "
                "subject, pose, colors, proportions and silhouette, but redraw it at "
                "higher quality with cleaner rounded 3D toy detail.",
            ),
        )
    return ", ".join(piece for piece in pieces if piece)


def prepare_reference_image(key: str, source: Path) -> Path:
    """Return a reference path whose shorter side meets the provider minimum."""
    with Image.open(source) as image:
        width, height = image.size
    if min(width, height) >= MIN_REFERENCE_SIDE:
        return source
    scale = MIN_REFERENCE_SIDE / min(width, height)
    size = (max(MIN_REFERENCE_SIDE, round(width * scale)), max(MIN_REFERENCE_SIDE, round(height * scale)))
    REFERENCE_DIR.mkdir(parents=True, exist_ok=True)
    destination = REFERENCE_DIR / f"{key}.png"
    with Image.open(source) as image:
        image.convert("RGBA").resize(size, Image.LANCZOS).save(destination, format="PNG")
    print(f"reference {key} upscaled {width}x{height} -> {size[0]}x{size[1]}")
    return destination


def resolve_reference(
    item: dict,
    base_dir: Path,
) -> tuple[Path | None, str | None]:
    mode = item.get("reference")
    if not mode:
        return None, None
    if mode == "current":
        target = REPO_ROOT / item["target"]
        if target.exists():
            target = prepare_reference_image(item["key"], target)
            return target, str(target.relative_to(REPO_ROOT))
        candidate = REFERENCE_DIR / f"{item['key']}.png"
        if candidate.exists():
            return candidate, str(candidate.relative_to(REPO_ROOT))
        return None, None
    if isinstance(mode, str) and mode.startswith("generated:"):
        source_key = mode.split(":", 1)[1]
        candidate = base_dir / f"{source_key}.png"
        if candidate.exists():
            return candidate, str(candidate.relative_to(REPO_ROOT))
        candidate = REFERENCE_DIR / f"{source_key}.png"
        if candidate.exists():
            return candidate, str(candidate.relative_to(REPO_ROOT))
        target = REPO_ROOT / f"public/assets/fluent/{source_key}.png"
        if target.exists():
            return target, str(target.relative_to(REPO_ROOT))
    return None, None


def prepare_references(items: list[dict]) -> None:
    REFERENCE_DIR.mkdir(parents=True, exist_ok=True)
    for item in items:
        if item.get("reference") != "current":
            continue
        target = REPO_ROOT / item["target"]
        if not target.exists():
            continue
        destination = REFERENCE_DIR / f"{item['key']}.png"
        if not destination.exists():
            destination.write_bytes(target.read_bytes())
            print(f"reference {item['key']} -> {destination.relative_to(REPO_ROOT)}")


def choose_items(items: list[dict], args: argparse.Namespace, assets: dict) -> list[dict]:
    if args.test:
        wanted = set(assets.get("test") or [item["key"] for item in items[:4]])
        items = [item for item in items if item["key"] in wanted]
    if args.only:
        patterns = [part.strip() for part in args.only.split(",")]
        items = [
            item for item in items
            if any(fnmatch.fnmatch(item["key"], pattern) for pattern in patterns)
        ]
    if args.limit:
        items = items[: args.limit]
    return items


def main() -> int:
    parser = argparse.ArgumentParser(description="OpenRouter game asset generation")
    parser.add_argument("--game", default="animal-farm", help="game asset set (default: animal-farm)")
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--check", action="store_true", help="check key and model catalog")
    parser.add_argument("--prepare-references", action="store_true")
    parser.add_argument("--test", action="store_true", help="four representative assets")
    parser.add_argument("--only", help="comma-separated keys or glob patterns")
    parser.add_argument("--limit", type=int)
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--max-cost", type=float)
    parser.add_argument("--sleep", type=float, default=1.0)
    args = parser.parse_args()

    models = load_json(CONFIG_DIR / "models.json")
    style = load_json(CONFIG_DIR / "style.json")
    assets = load_json(DATA_DIR / f"assets.{args.game}.json")
    items = choose_items(assets["items"], args, assets)
    output_root = REPO_ROOT / "public" / "assets" / "generated-openrouter" / args.game

    if args.check:
        key = load_api_key()
        print(f"OPENROUTER_API_KEY: {'set' if key else 'missing'}")
        catalog = ModelCatalog(allow_network=True)
        ids = [models["base"], models["character"], *models.get("fallback", [])]
        for model in ids:
            info = catalog.get(model)
            print(
                f"{model}: {'available' if info else 'NOT FOUND'}"
                f", references={catalog.supports_reference(model)}"
                f", transparent={catalog.supports_transparent(model)}"
            )
        return 0 if key else 2

    if args.prepare_references:
        prepare_references(assets["items"])
        return 0

    print(f"game: {assets['game']}")
    print(f"items: {len(items)}")
    for item in items:
        print(
            f"  {item['key']:<22} {item['category']:<10} "
            f"{item['model']:<9} ref={item.get('reference') or '-'}"
        )

    if args.dry_run:
        client = OpenRouterClient(models, api_key="", max_cost=args.max_cost)
        for item in items:
            model = models[item["model"]]
            reference, reference_name = resolve_reference(item, output_root / "base")
            if not client.catalog.supports_reference(model):
                reference, reference_name = None, None
            prompt = build_prompt(
                item,
                style,
                reference_name,
                client.catalog.supports_transparent(model),
            )
            print(f"\n[{item['key']}] {model}")
            print(prompt)
        return 0

    client = OpenRouterClient(models, max_cost=args.max_cost)
    if not client.check_key():
        print(
            "OPENROUTER_API_KEY is missing. Add it to .env or export it.",
            file=sys.stderr,
        )
        return 2

    manifest_path = DATA_DIR / f"{args.game}_manifest.json"
    manifest: list[dict] = []
    if manifest_path.exists():
        try:
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        except Exception:
            manifest = []

    base_dir = output_root / "base"
    review_dir = output_root / "review"
    raw_dir = output_root / "raw"
    base_dir.mkdir(parents=True, exist_ok=True)
    review_dir.mkdir(parents=True, exist_ok=True)
    raw_dir.mkdir(parents=True, exist_ok=True)

    failures: list[tuple[str, str]] = []
    total_cost = 0.0
    import time
    for item in items:
        group_dir = review_dir if item["output"] == "review" else base_dir
        target = group_dir / f"{item['key']}.png"
        if target.exists() and not args.force:
            print(f"skip existing {item['key']}")
            continue

        model = models[item["model"]]
        reference, reference_name = resolve_reference(item, base_dir)
        if not client.catalog.supports_reference(model):
            reference, reference_name = None, None
        transparent = client.catalog.supports_transparent(model)
        prompt = build_prompt(item, style, reference_name, transparent)
        reference_url = data_url(reference) if reference else None

        try:
            result = client.generate(
                key=item["key"],
                prompt=prompt,
                model_id=model,
                aspect_ratio=item.get("aspect_ratio", "1:1"),
                resolution=item.get("resolution", "1K" if item["category"] != "background" else "2K"),
                alpha=bool(item.get("alpha", True)),
                reference_data_url=reference_url,
            )
            raw_name = raw_dir / f"{item['key']}.png"
            raw_name.write_bytes(result["bytes"])

            from PIL import Image
            import io
            image = Image.open(io.BytesIO(result["bytes"]))
            if item["category"] == "background":
                size = style["background"]
                processed = normalize_background(
                    image, int(size["width"]), int(size["height"])
                )
            else:
                processed = normalize_sprite(
                    image,
                    int(item.get("size", 512)),
                    global_key=bool(item.get("global_key")),
                    key_shadow=bool(item.get("key_shadow")),
                    top_key=float(item.get("top_key") or 0.0),
                    aspect=item.get("aspect"),
                )
            processed.save(target, format="PNG", optimize=True)

            entry = {
                "key": item["key"],
                "category": item["category"],
                "model": result["model"],
                "prompt": prompt,
                "reference": reference_name,
                "output": str(target.relative_to(REPO_ROOT)),
                "cost": result.get("cost"),
                "usage": result.get("usage"),
                "created_at": datetime.now(timezone.utc).isoformat(),
            }
            manifest.append(entry)
            cost = result.get("cost")
            if isinstance(cost, (int, float)):
                total_cost += float(cost)
            print(
                f"ok {item['key']} -> {target.relative_to(REPO_ROOT)} "
                f"(cost={cost if cost is not None else '?'})"
            )
        except DailyCapExceeded as error:
            print(f"stopped: {error}", file=sys.stderr)
            break
        except Exception as error:
            failures.append((item["key"], str(error)))
            print(f"FAIL {item['key']}: {error}", file=sys.stderr)
        time.sleep(max(0.0, args.sleep))

    manifest_path.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    contact_sheet(
        sorted(base_dir.glob("*.png")) + sorted(review_dir.glob("*.png")),
        output_root / "_contact-sheet.png",
        columns=5,
    )
    if total_cost:
        print(f"recorded cost: ${total_cost:.4f}")
    print(f"manifest: {manifest_path.relative_to(REPO_ROOT)}")
    print(f"review: {output_root.relative_to(REPO_ROOT)}")
    if failures:
        print(f"failures: {len(failures)}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
