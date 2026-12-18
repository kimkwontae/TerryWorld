#!/usr/bin/env python3
"""Remove the built-in helmeted driver node from the Kenney kart GLBs.

The CC0 Kenney karts include a helmeted driver mesh named `character`. The
3D bumper-car game replaces that driver with a clean seated character built in
Three.js, so this script removes the `character` node from the kart scene and
writes the updated GLBs to public/assets/3d/bumper-cars/. The original CC0
files stay in tools/assetgen/sources/kenney-car-kit/ for reproducibility.

    python tools/assetgen/remove_bumper_helmets.py
"""
from __future__ import annotations

import json
import struct
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parent.parent
SOURCE = HERE / "sources" / "kenney-car-kit"
OUT = REPO_ROOT / "public" / "assets" / "3d" / "bumper-cars"
KARTS = ["kart-oozi", "kart-oopi", "kart-ooli", "kart-oobi", "kart-oodi"]

BINARY_CHUNK_JSON = 0x4E4F534A
BINARY_CHUNK_BIN = 0x004E4942


def read_glb(path: Path) -> tuple[dict, bytes]:
    data = path.read_bytes()
    magic, version, _length = struct.unpack("<III", data[:12])
    if magic != 0x46546C67 or version != 2:
        raise ValueError(f"Not a glTF 2.0 binary: {path}")
    offset = 12
    chunks: list[tuple[int, bytes]] = []
    while offset < len(data):
        length, kind = struct.unpack("<II", data[offset : offset + 8])
        chunks.append((kind, data[offset + 8 : offset + 8 + length]))
        offset += 8 + length
    json_chunk = next(payload for kind, payload in chunks if kind == BINARY_CHUNK_JSON)
    bin_chunk = next(payload for kind, payload in chunks if kind == BINARY_CHUNK_BIN)
    return json.loads(json_chunk.decode("utf-8")), bin_chunk


def write_glb(path: Path, gltf: dict, bin_chunk: bytes) -> None:
    json_bytes = json.dumps(gltf, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    pad = (-len(json_bytes)) % 4
    json_chunk = json_bytes + b" " * pad

    total = 12 + 8 + len(json_chunk) + 8 + len(bin_chunk)
    header = struct.pack("<III", 0x46546C67, 2, total)
    json_header = struct.pack("<II", len(json_chunk), BINARY_CHUNK_JSON)
    bin_header = struct.pack("<II", len(bin_chunk), BINARY_CHUNK_BIN)
    path.write_bytes(header + json_header + json_chunk + bin_header + bin_chunk)


def strip_character(name: str) -> None:
    gltf, bin_chunk = read_glb(SOURCE / f"{name}.glb")
    character_nodes = {
        index
        for index, node in enumerate(gltf.get("nodes", []))
        if node.get("name") == "character"
    }
    if not character_nodes:
        raise RuntimeError(f"No character node in {name}.glb")
    for node in gltf.get("nodes", []):
        if "children" in node:
            node["children"] = [child for child in node["children"] if child not in character_nodes]
    for scene in gltf.get("scenes", []):
        if "nodes" in scene:
            scene["nodes"] = [child for child in scene["nodes"] if child not in character_nodes]
    write_glb(OUT / f"{name}.glb", gltf, bin_chunk)


def main() -> int:
    for name in KARTS:
        strip_character(name)
        print(f"{name}: removed built-in helmeted driver node")
    # The cone is unchanged; keep the output copy in sync with the source.
    (OUT / "cone.glb").write_bytes((SOURCE / "cone.glb").read_bytes())
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
