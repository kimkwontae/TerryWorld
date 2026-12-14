#!/usr/bin/env python3
"""Draw a flat side-view toy train and equal passenger windows.

The previous AI-generated carriage was a 3/4 perspective, so the car body looked
twisted and every window had a different size. This script is the source of
truth for the train car/locomotive PNGs and for trainLayout.ts.

    python tools/assetgen/train_side_art.py
"""
from __future__ import annotations

import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parent.parent
OUT = REPO_ROOT / "public" / "assets" / "fluent"
LAYOUT = REPO_ROOT / "src" / "games" / "train-travel" / "trainLayout.ts"
TMP = REPO_ROOT / "public" / "assets" / "_train_svg"
CAR_W, CAR_H = 512, 278
ENGINE_W, ENGINE_H = 512, 384

# All three passenger windows share this geometry. The windows are deliberately
# large so a seated passenger's face is easy to see.
WIN_X = (170, 270, 370)
WIN_Y = 82
WIN_W = 72
WIN_H = 88
WIN_R = 14

CARS = {
    "yellow": {
        "body": "#f5c242",
        "light": "#ffdc72",
        "dark": "#d99a26",
        "trim": "#fff3c4",
    },
    "pink": {
        "body": "#f28cb2",
        "light": "#ffb6d1",
        "dark": "#d56690",
        "trim": "#ffe3ef",
    },
    "green": {
        "body": "#6fcf8b",
        "light": "#a3e6b5",
        "dark": "#4aa96a",
        "trim": "#e1f8e8",
    },
    "blue": {
        "body": "#58a9e8",
        "light": "#8fcdf7",
        "dark": "#3a83c2",
        "trim": "#e0f3ff",
    },
}

ROOF = {"body": "#5cb4e6", "light": "#8fd8f8", "dark": "#3d8fc4"}
WHEEL = "#2e3438"
HUB = "#6b7280"
METAL = "#cbd5e1"


def car_svg(key: str) -> str:
    c = CARS[key]
    holes = "".join(
        f'<rect x="{x}" y="{WIN_Y}" width="{WIN_W}" height="{WIN_H}" rx="{WIN_R}" fill="black"/>'
        for x in WIN_X
    )
    wheel_xs = (140, 230, 330, 420)
    wheels = "".join(
        f"""
    <circle cx="{x}" cy="224" r="25" fill="{WHEEL}"/>
    <circle cx="{x}" cy="224" r="16" fill="#4b5563"/>
    <circle cx="{x}" cy="224" r="8" fill="{HUB}"/>
    <circle cx="{x}" cy="224" r="3.5" fill="#e5e7eb"/>
    <circle cx="{x - 7}" cy="217" r="4" fill="#ffffff" opacity="0.18"/>"""
        for x in wheel_xs
    )
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{CAR_W}" height="{CAR_H}" viewBox="0 0 {CAR_W} {CAR_H}">
  <defs>
    <linearGradient id="body" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="{c['light']}"/>
      <stop offset="0.5" stop-color="{c['body']}"/>
      <stop offset="1" stop-color="{c['dark']}"/>
    </linearGradient>
    <linearGradient id="roof" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="{ROOF['light']}"/>
      <stop offset="0.55" stop-color="{ROOF['body']}"/>
      <stop offset="1" stop-color="{ROOF['dark']}"/>
    </linearGradient>
    <mask id="windows">
      <rect width="{CAR_W}" height="{CAR_H}" fill="white"/>
      {holes}
    </mask>
  </defs>

  <g mask="url(#windows)">
    <rect x="58" y="64" width="396" height="150" rx="26" fill="url(#body)"/>
    <rect x="58" y="64" width="396" height="150" rx="26" fill="none" stroke="{c['dark']}" stroke-opacity="0.35" stroke-width="3"/>

    <rect x="48" y="28" width="416" height="50" rx="24" fill="url(#roof)"/>
    <rect x="54" y="70" width="404" height="10" rx="5" fill="{ROOF['dark']}" opacity="0.35"/>
    <rect x="64" y="34" width="384" height="12" rx="6" fill="#ffffff" opacity="0.32"/>

    <rect x="72" y="80" width="368" height="36" rx="18" fill="#ffffff" opacity="0.10"/>
    <rect x="64" y="190" width="384" height="22" rx="11" fill="{c['dark']}" opacity="0.28"/>

    <rect x="74" y="84" width="58" height="116" rx="12" fill="{c['dark']}" opacity="0.22"/>
    <rect x="79" y="89" width="48" height="106" rx="10" fill="{c['light']}" opacity="0.22"/>
    <rect x="118" y="130" width="8" height="18" rx="4" fill="{c['dark']}" opacity="0.65"/>
    <rect x="150" y="76" width="4" height="132" rx="2" fill="{c['dark']}" opacity="0.18"/>
  </g>

  <rect x="26" y="206" width="34" height="20" rx="8" fill="{WHEEL}"/>
  <rect x="42" y="211" width="12" height="10" rx="5" fill="{METAL}"/>
  <rect x="452" y="206" width="34" height="20" rx="8" fill="{WHEEL}"/>
  <rect x="458" y="211" width="12" height="10" rx="5" fill="{METAL}"/>
  {wheels}
</svg>
"""


def engine_svg() -> str:
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{ENGINE_W}" height="{ENGINE_H}" viewBox="0 0 {ENGINE_W} {ENGINE_H}">
  <defs>
    <linearGradient id="red" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ff6b5f"/>
      <stop offset="0.55" stop-color="#e8433c"/>
      <stop offset="1" stop-color="#b92828"/>
    </linearGradient>
    <linearGradient id="black" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#4b5259"/>
      <stop offset="0.5" stop-color="#30363b"/>
      <stop offset="1" stop-color="#1e2327"/>
    </linearGradient>
    <linearGradient id="wheel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ff7165"/>
      <stop offset="1" stop-color="#b92828"/>
    </linearGradient>
  </defs>

  <!-- wheels first; the chassis covers their tops -->
  <g>
    <circle cx="150" cy="330" r="44" fill="{WHEEL}"/>
    <circle cx="150" cy="330" r="34" fill="url(#wheel)"/>
    <circle cx="150" cy="330" r="12" fill="#fff1cf"/>
    <circle cx="150" cy="330" r="5" fill="#b92828"/>
    <circle cx="250" cy="330" r="44" fill="{WHEEL}"/>
    <circle cx="250" cy="330" r="34" fill="url(#wheel)"/>
    <circle cx="250" cy="330" r="12" fill="#fff1cf"/>
    <circle cx="250" cy="330" r="5" fill="#b92828"/>
    <circle cx="350" cy="330" r="44" fill="{WHEEL}"/>
    <circle cx="350" cy="330" r="34" fill="url(#wheel)"/>
    <circle cx="350" cy="330" r="12" fill="#fff1cf"/>
    <circle cx="350" cy="330" r="5" fill="#b92828"/>
    <circle cx="452" cy="338" r="23" fill="{WHEEL}"/>
    <circle cx="452" cy="338" r="15" fill="url(#wheel)"/>
    <circle cx="452" cy="338" r="6" fill="#fff1cf"/>
  </g>

  <!-- chassis and buffer beam -->
  <rect x="58" y="286" width="418" height="36" rx="16" fill="url(#red)"/>
  <rect x="58" y="316" width="418" height="10" rx="5" fill="#9e2020" opacity="0.5"/>
  <rect x="430" y="270" width="62" height="24" rx="10" fill="url(#red)"/>
  <rect x="438" y="276" width="46" height="8" rx="4" fill="#ffd4c8" opacity="0.55"/>

  <!-- cab -->
  <rect x="48" y="120" width="128" height="180" rx="18" fill="url(#red)"/>
  <rect x="38" y="92" width="148" height="42" rx="16" fill="url(#black)"/>
  <rect x="44" y="88" width="136" height="16" rx="8" fill="#1e2327"/>
  <rect x="58" y="104" width="108" height="10" rx="5" fill="#ff8c80" opacity="0.55"/>
  <rect x="68" y="150" width="36" height="62" rx="8" fill="#1f2937"/>
  <rect x="116" y="150" width="36" height="62" rx="8" fill="#1f2937"/>
  <rect x="70" y="153" width="32" height="16" rx="6" fill="#8fd8f8" opacity="0.35"/>
  <rect x="118" y="153" width="32" height="16" rx="6" fill="#8fd8f8" opacity="0.35"/>
  <rect x="66" y="146" width="40" height="70" rx="10" fill="none" stroke="#fff1cf" stroke-opacity="0.55" stroke-width="3"/>
  <rect x="114" y="146" width="40" height="70" rx="10" fill="none" stroke="#fff1cf" stroke-opacity="0.55" stroke-width="3"/>

  <!-- boiler -->
  <rect x="168" y="152" width="270" height="124" rx="62" fill="url(#black)"/>
  <rect x="220" y="152" width="16" height="124" rx="8" fill="url(#red)"/>
  <rect x="292" y="152" width="16" height="124" rx="8" fill="url(#red)"/>
  <rect x="364" y="152" width="16" height="124" rx="8" fill="url(#red)"/>
  <rect x="186" y="164" width="230" height="26" rx="13" fill="#ffffff" opacity="0.08"/>

  <!-- steam dome and chimney -->
  <rect x="292" y="112" width="58" height="54" rx="26" fill="url(#black)"/>
  <rect x="286" y="156" width="70" height="10" rx="5" fill="url(#red)"/>
  <rect x="394" y="56" width="38" height="112" rx="10" fill="url(#black)"/>
  <rect x="382" y="48" width="62" height="18" rx="8" fill="#1e2327"/>
  <rect x="386" y="142" width="54" height="12" rx="6" fill="url(#red)"/>

  <!-- boiler front and headlamp -->
  <ellipse cx="432" cy="214" rx="24" ry="38" fill="url(#black)"/>
  <ellipse cx="432" cy="214" rx="18" ry="30" fill="#3c4349"/>
  <circle cx="438" cy="214" r="11" fill="#fff1cf"/>
  <circle cx="438" cy="214" r="6" fill="#ffd166"/>

  <!-- cowcatcher -->
  <path d="M462 300 L506 300 L506 352 L462 344 Z" fill="#1e2327"/>
  <path d="M470 304 L500 304 M468 314 L502 314 M466 324 L504 324 M465 334 L505 334" stroke="#e8433c" stroke-width="5" stroke-linecap="round"/>

  <!-- connecting rod -->
  <rect x="118" y="316" width="280" height="12" rx="6" fill="#cbd5e1"/>
  <circle cx="150" cy="322" r="8" fill="#fff1cf"/>
  <circle cx="250" cy="322" r="8" fill="#fff1cf"/>
  <circle cx="350" cy="322" r="8" fill="#fff1cf"/>
</svg>
"""


def run() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    TMP.mkdir(parents=True, exist_ok=True)
    for key in CARS:
        svg = TMP / f"train-car-{key}.svg"
        svg.write_text(car_svg(key), encoding="utf-8")
        subprocess.run(
            [
                "rsvg-convert",
                "-w",
                str(CAR_W),
                "-h",
                str(CAR_H),
                str(svg),
                "-o",
                str(OUT / f"train-car-{key}.png"),
            ],
            check=True,
        )
        print("wrote", OUT / f"train-car-{key}.png")

    engine = TMP / "train-locomotive.svg"
    engine.write_text(engine_svg(), encoding="utf-8")
    subprocess.run(
        [
            "rsvg-convert",
            "-w",
            str(ENGINE_W),
            "-h",
            str(ENGINE_H),
            str(engine),
            "-o",
            str(OUT / "train-locomotive.png"),
        ],
        check=True,
    )
    print("wrote", OUT / "train-locomotive.png")

    windows = "\n".join(
        f"  {{ nx: {(x + WIN_W / 2) / CAR_W:.4f}, "
        f"ny: {(WIN_Y + WIN_H / 2) / CAR_H:.4f}, "
        f"nw: {WIN_W / CAR_W:.4f}, nh: {WIN_H / CAR_H:.4f} }},"
        for x in WIN_X
    )
    LAYOUT.write_text(
        f"""// Generated by tools/assetgen/train_side_art.py - do not edit by hand.
// Flat side-view carriage: every passenger window has the same size.
export interface TrainCarWindow {{
  nx: number;
  ny: number;
  nw: number;
  nh: number;
}}

export const TRAIN_CAR_DISPLAY = {{ width: 280, height: 152 }} as const;
export const TRAIN_CAR_LEFTS = [-780, -550, -320, -90] as const;
export const TRAIN_CAR_KEYS = [
  'train-car-yellow',
  'train-car-pink',
  'train-car-green',
  'train-car-blue',
] as const;

export const TRAIN_CAR_WINDOWS: TrainCarWindow[] = [
{windows}
];
""",
        encoding="utf-8",
    )
    print("wrote", LAYOUT)


if __name__ == "__main__":
    run()
