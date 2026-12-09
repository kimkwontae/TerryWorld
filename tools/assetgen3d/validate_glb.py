#!/usr/bin/env python3
"""Validate GLB files and their manifest without extra dependencies.

Checks:
- GLB magic/version and embedded buffers (no external .bin)
- glTF 2.0 asset version
- scene/node/mesh/material counts
- triangle count from accessors
- POSITION accessor bounds
- manifest entries point at existing files and license/provenance is present

    python tools/assetgen3d/validate_glb.py public/assets/3d/aquarium
"""
from __future__ import annotations

import json
import struct
import sys
from pathlib import Path

GLB_MAGIC = 0x46546C67
JSON_CHUNK = 0x4E4F534A
BIN_CHUNK = 0x004E4942


def read_glb(path: Path) -> dict:
    data = path.read_bytes()
    if len(data) < 12:
        raise ValueError("file is too small for GLB")
    magic, version, length = struct.unpack_from("<III", data, 0)
    if magic != GLB_MAGIC:
        raise ValueError("not a GLB file")
    if version != 2:
        raise ValueError(f"unsupported GLB version {version}")
    if length != len(data):
        raise ValueError(f"header length {length} != file length {len(data)}")

    offset = 12
    json_doc = None
    while offset + 8 <= len(data):
        chunk_length, chunk_type = struct.unpack_from("<II", data, offset)
        offset += 8
        chunk = data[offset : offset + chunk_length]
        offset += chunk_length
        if chunk_type == JSON_CHUNK:
            json_doc = json.loads(chunk.decode("utf-8"))
        elif chunk_type == BIN_CHUNK:
            pass
    if json_doc is None:
        raise ValueError("missing JSON chunk")
    return json_doc


def triangle_count(doc: dict) -> int:
    accessors = doc.get("accessors", [])
    total = 0
    for mesh in doc.get("meshes", []):
        for primitive in mesh.get("primitives", []):
            indices = primitive.get("indices")
            if indices is not None and indices < len(accessors):
                total += int(accessors[indices].get("count", 0)) // 3
                continue
            attributes = primitive.get("attributes", {})
            position = attributes.get("POSITION")
            if position is not None and position < len(accessors):
                total += int(accessors[position].get("count", 0)) // 3
    return total


def position_bounds(doc: dict) -> tuple[list[float] | None, list[float] | None]:
    accessors = doc.get("accessors", [])
    low = None
    high = None
    for accessor in accessors:
        if accessor.get("type") != "VEC3":
            continue
        name = accessor.get("name", "")
        if name and "POSITION" not in name.upper() and "." not in name:
            # Accessors may be unnamed; still use min/max when present.
            pass
        a_min = accessor.get("min")
        a_max = accessor.get("max")
        if a_min is None or a_max is None:
            continue
        if low is None:
            low = [float(value) for value in a_min]
            high = [float(value) for value in a_max]
        else:
            low = [min(low[index], float(a_min[index])) for index in range(3)]
            high = [max(high[index], float(a_max[index])) for index in range(3)]
    return low, high


def validate_file(path: Path, expected_triangles: int | None = None) -> list[str]:
    errors: list[str] = []
    try:
        doc = read_glb(path)
    except Exception as exc:  # noqa: BLE001 - report file-specific failure
        return [f"{path.name}: {exc}"]

    asset = doc.get("asset", {})
    if not str(asset.get("version", "")).startswith("2"):
        errors.append(f"{path.name}: asset.version is not 2.x")
    for buffer in doc.get("buffers", []):
        uri = buffer.get("uri")
        if uri and not uri.startswith("data:"):
            errors.append(f"{path.name}: external buffer URI {uri!r}")

    for image in doc.get("images", []):
        uri = image.get("uri")
        if uri and not uri.startswith("data:"):
            errors.append(f"{path.name}: external image URI {uri!r}")

    triangles = triangle_count(doc)
    if expected_triangles is not None and triangles != expected_triangles:
        errors.append(
            f"{path.name}: triangle count {triangles} != manifest {expected_triangles}"
        )
    if triangles > 20000:
        errors.append(f"{path.name}: {triangles} triangles exceeds 20k budget")

    low, high = position_bounds(doc)
    nodes = len(doc.get("nodes", []))
    meshes = len(doc.get("meshes", []))
    materials = len(doc.get("materials", []))
    print(
        f"{path.name}: nodes={nodes} meshes={meshes} materials={materials} "
        f"triangles={triangles} "
        + (
            f"bounds={[round(v, 3) for v in low]}..{[round(v, 3) for v in high]}"
            if low and high
            else "bounds=n/a"
        )
    )
    return errors


def main() -> int:
    root = Path(sys.argv[1] if len(sys.argv) > 1 else "public/assets/3d/aquarium")
    manifest_path = root / "manifest.json"
    errors: list[str] = []
    manifest = None
    if manifest_path.exists():
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        for key, entry in manifest.get("models", {}).items():
            file = entry.get("file")
            if not file:
                errors.append(f"manifest {key}: missing file")
                continue
            target = root / file
            if not target.exists():
                errors.append(f"manifest {key}: {file} not found")
                continue
            if not entry.get("license"):
                errors.append(f"manifest {key}: missing license")
            if not entry.get("provenance") and not manifest.get("generator"):
                errors.append(f"manifest {key}: missing provenance/generator")
            errors.extend(validate_file(target, entry.get("triangles")))
    else:
        print(f"no manifest at {manifest_path}; validating loose GLBs")
        for path in sorted(root.glob("*.glb")):
            errors.extend(validate_file(path))

    if errors:
        print("\nFAILED")
        for error in errors:
            print(" -", error)
        return 1
    print("\nOK")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
