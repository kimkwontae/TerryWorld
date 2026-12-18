#!/usr/bin/env python3
"""Remove the white driver helmet from the Kenney kart GLBs.

The CC0 Kenney karts include a helmet shell in the single `character` mesh.
We filter that mesh's triangles by their texture colour (white/light lavender),
leaving the driver's hair and face visible, and write the updated GLBs to
public/assets/3d/bumper-cars/. The original CC0 files stay in tools/assetgen/
sources/kenney-car-kit/ for reproducibility.

    python tools/assetgen/remove_bumper_helmets.py
"""
from __future__ import annotations

import json
import math
import struct
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parent.parent
SOURCE = HERE / "sources" / "kenney-car-kit"
OUT = REPO_ROOT / "public" / "assets" / "3d" / "bumper-cars"
TEXTURE = SOURCE / "Textures" / "colormap.png"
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


def accessor_slice(gltf: dict, bin_chunk: bytes, accessor_index: int, dtype: str, components: int) -> np.ndarray:
    accessor = gltf["accessors"][accessor_index]
    view = gltf["bufferViews"][accessor["bufferView"]]
    offset = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
    itemsize = np.dtype(dtype).itemsize * components
    stride = view.get("byteStride", itemsize)
    if stride == itemsize:
        return np.frombuffer(
            bin_chunk, dtype=dtype, count=accessor["count"] * components, offset=offset
        ).reshape(accessor["count"], components)
    result = np.zeros((accessor["count"], components), dtype=dtype)
    for index in range(accessor["count"]):
        result[index] = np.frombuffer(
            bin_chunk, dtype=dtype, count=components, offset=offset + index * stride
        )
    return result


def sample_texture(texture: np.ndarray, u: float, v: float) -> tuple[int, int, int]:
    height, width = texture.shape[:2]
    u = u - math.floor(u)
    v = v - math.floor(v)
    x = min(width - 1, max(0, int(u * width)))
    y = min(height - 1, max(0, int(v * height)))
    return tuple(int(value) for value in texture[y, x, :3])


def is_white_helmet(color: tuple[int, int, int]) -> bool:
    peak = max(color)
    trough = min(color)
    return peak > 145 and peak - trough < 48


def filter_kart(name: str, texture: np.ndarray) -> int:
    source_path = SOURCE / f"{name}.glb"
    gltf, bin_chunk = read_glb(source_path)

    character_mesh = None
    for node in gltf["nodes"]:
        if node.get("name") == "character":
            character_mesh = node["mesh"]
            break
    if character_mesh is None:
        raise RuntimeError(f"No character node in {source_path}")

    removed_triangles = 0
    for primitive in gltf["meshes"][character_mesh]["primitives"]:
        if "indices" not in primitive:
            raise RuntimeError(f"Character mesh has no indices: {source_path}")
        positions = accessor_slice(gltf, bin_chunk, primitive["attributes"]["POSITION"], "<f4", 3)
        uvs = accessor_slice(gltf, bin_chunk, primitive["attributes"]["TEXCOORD_0"], "<f4", 2)
        accessor = gltf["accessors"][primitive["indices"]]
        if accessor["componentType"] != 5123:
            raise RuntimeError(f"Expected UNSIGNED_SHORT indices in {source_path}")
        view = gltf["bufferViews"][accessor["bufferView"]]
        offset = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
        indices = np.frombuffer(
            bin_chunk, dtype="<u2", count=accessor["count"], offset=offset
        ).astype(np.int32)

        kept: list[int] = []
        for start in range(0, len(indices), 3):
            triangle = indices[start : start + 3]
            colors = [sample_texture(texture, float(uvs[i, 0]), float(uvs[i, 1])) for i in triangle]
            if all(is_white_helmet(color) for color in colors):
                removed_triangles += 1
            else:
                kept.extend(int(value) for value in triangle)

        filtered = np.array(kept, dtype="<u2")
        if len(filtered) > len(indices):
            raise RuntimeError("Filtered indices grew unexpectedly")
        write_offset = offset
        bin_array = bytearray(bin_chunk)
        bin_array[write_offset : write_offset + len(filtered) * 2] = filtered.tobytes()
        bin_chunk = bytes(bin_array)
        accessor["count"] = int(len(filtered))
        if len(filtered):
            accessor["min"] = [int(filtered.min())]
            accessor["max"] = [int(filtered.max())]
        else:
            accessor.pop("min", None)
            accessor.pop("max", None)

    write_glb(OUT / f"{name}.glb", gltf, bin_chunk)
    return removed_triangles


def main() -> int:
    texture = np.asarray(Image.open(TEXTURE).convert("RGBA"))
    for name in KARTS:
        removed = filter_kart(name, texture)
        print(f"{name}: removed {removed} helmet triangles")
    # The cone is unchanged; keep the output copy in sync with the source.
    (OUT / "cone.glb").write_bytes((SOURCE / "cone.glb").read_bytes())
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
