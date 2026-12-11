#!/usr/bin/env python3
"""Draw the Taeri amusement-park logo and generate Android launcher icons."""
from __future__ import annotations

import subprocess
from pathlib import Path

from PIL import Image, ImageDraw

REPO = Path(__file__).resolve().parents[2]
OUT = REPO / "public" / "assets" / "fluent"
TMP = REPO / "public" / "assets" / "_park_svg"
ANDROID = REPO / "android" / "app" / "src" / "main" / "res"

SVG = """<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#d6efff"/><stop offset="1" stop-color="#f2fdf9"/>
    </linearGradient>
    <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#b9e8c9"/><stop offset="1" stop-color="#8fcfaa"/>
    </linearGradient>
  </defs>
  <circle cx="256" cy="256" r="238" fill="#fff8ee" stroke="#ffd166" stroke-width="16"/>
  <circle cx="256" cy="256" r="216" fill="url(#sky)"/>
  <ellipse cx="256" cy="404" rx="220" ry="78" fill="url(#grass)"/>
  <circle cx="382" cy="160" r="34" fill="#ffd166" stroke="#f5b93c" stroke-width="6"/>
  <g stroke="#ffd166" stroke-width="7" stroke-linecap="round">
    <path d="M382 112v-18M382 208v18M334 160h-18M430 160h18M348 126l-13-13M416 194l13 13M348 194l-13 13M416 126l13-13"/>
  </g>
  <g fill="#ffffff" opacity="0.9">
    <ellipse cx="160" cy="132" rx="42" ry="22"/><ellipse cx="196" cy="124" rx="32" ry="20"/>
    <ellipse cx="320" cy="104" rx="34" ry="18"/><ellipse cx="350" cy="98" rx="26" ry="15"/>
  </g>
  <g stroke="#ffffff" stroke-width="7" stroke-linecap="round">
    <path d="M190 256L150 394M190 256L230 394M190 256v-84M190 256h84M190 256l-60-60M190 256l60-60M190 256l-60 60M190 256l60 60"/>
  </g>
  <circle cx="190" cy="256" r="92" fill="none" stroke="#f472b6" stroke-width="16"/>
  <circle cx="190" cy="256" r="18" fill="#ffffff"/>
  <g>
    <circle cx="190" cy="164" r="15" fill="#ef6a5b"/><circle cx="274" cy="256" r="15" fill="#58a9e8"/>
    <circle cx="190" cy="348" r="15" fill="#f5c242"/><circle cx="106" cy="256" r="15" fill="#6fcf8b"/>
    <circle cx="250" cy="196" r="15" fill="#a78bfa"/><circle cx="250" cy="316" r="15" fill="#fb923c"/>
    <circle cx="130" cy="316" r="15" fill="#60a5fa"/><circle cx="130" cy="196" r="15" fill="#f472b6"/>
  </g>
  <path d="M300 388L370 238L440 388Z" fill="#ef6a5b"/>
  <path d="M322 388L370 272L418 388Z" fill="#fff8ee"/>
  <path d="M348 388L370 316L392 388Z" fill="#ef6a5b"/>
  <path d="M370 238v-34" stroke="#7c3f2c" stroke-width="7" stroke-linecap="round"/>
  <path d="M370 206l34 10-34 18Z" fill="#ffd166"/>
  <rect x="88" y="352" width="22" height="58" rx="8" fill="#a97c56"/>
  <circle cx="99" cy="330" r="46" fill="#6fcf8b"/><circle cx="72" cy="350" r="30" fill="#8fd8a5"/>
  <circle cx="128" cy="350" r="28" fill="#57b77d"/>
</svg>
"""


def render_icon() -> Path:
    OUT.mkdir(parents=True, exist_ok=True)
    TMP.mkdir(parents=True, exist_ok=True)
    source = TMP / "icon-park.svg"
    source.write_text(SVG, encoding="utf-8")
    target = OUT / "icon-park.png"
    subprocess.run(
        ["rsvg-convert", "-w", "512", "-h", "512", str(source), "-o", str(target)],
        check=True,
    )
    return target


def launcher_base(icon: Image.Image, size: int, round_mask: bool) -> Image.Image:
    background = Image.new("RGBA", (size, size), (203, 233, 255, 255))
    draw = ImageDraw.Draw(background)
    for y in range(size):
        t = y / max(1, size - 1)
        color = (
            int(203 + (255 - 203) * t),
            int(233 + (248 - 233) * t),
            int(255 + (238 - 255) * t),
            255,
        )
        draw.line((0, y, size, y), fill=color)
    inner = icon.resize((int(size * 0.94), int(size * 0.94)), Image.LANCZOS)
    background.alpha_composite(
        inner,
        ((size - inner.width) // 2, (size - inner.height) // 2),
    )
    if round_mask:
        mask = Image.new("L", (size, size), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
        background.putalpha(mask)
    return background


def foreground(icon: Image.Image, size: int) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    inner = icon.resize((int(size * 0.68), int(size * 0.68)), Image.LANCZOS)
    canvas.alpha_composite(
        inner,
        ((size - inner.width) // 2, (size - inner.height) // 2),
    )
    return canvas


def main() -> None:
    icon = Image.open(render_icon()).convert("RGBA")
    sizes = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
    foreground_sizes = {
        "mdpi": 108,
        "hdpi": 162,
        "xhdpi": 216,
        "xxhdpi": 324,
        "xxxhdpi": 432,
    }
    for density, size in sizes.items():
        folder = ANDROID / f"mipmap-{density}"
        folder.mkdir(parents=True, exist_ok=True)
        launcher_base(icon, size, False).save(folder / "ic_launcher.png")
        launcher_base(icon, size, True).save(folder / "ic_launcher_round.png")
        foreground(icon, foreground_sizes[density]).save(
            folder / "ic_launcher_foreground.png"
        )
        print("wrote", folder)

    colors = ANDROID / "values" / "ic_launcher_background.xml"
    colors.write_text(
        """<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#CBE9FF</color>
</resources>
""",
        encoding="utf-8",
    )
    print("wrote", colors)


if __name__ == "__main__":
    main()
