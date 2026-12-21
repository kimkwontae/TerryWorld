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
WIN_X = (90, 210, 330)
WIN_Y = 72
WIN_W = 92
WIN_H = 98
WIN_R = 20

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

def gradient(name, *colors, horizontal=False):
    axis = 'x2="1" y2="0"' if horizontal else 'x2="0" y2="1"'
    stops = ''.join(
        f'<stop offset="{i/(len(colors)-1):.3f}" stop-color="{color}"/>'
        for i, color in enumerate(colors)
    )
    return f'<linearGradient id="{name}" {axis}>{stops}</linearGradient>'


def finishes():
    return ''.join([
        gradient('gold', '#fff1a2', '#ffc44f', '#db7326', '#ffbf49'),
        gradient('brass', '#b4641e', '#fff2a1', '#ffb532', '#bd551e', horizontal=True),
        gradient('teal', '#60ced2', '#148997', '#175971', '#123958'),
        gradient('red', '#ff9876', '#ff5c53', '#df3346', '#9e263f'),
        gradient('navy', '#456580', '#193753', '#102238'),
        gradient('glass', '#37889f', '#8ed8df', '#d8f8f0'),
    ])


def wheel(x, y, size):
    spokes = ''.join(
        f'<rect x="-2" y="-19" width="4" height="17" rx="2" transform="rotate({angle})"/>'
        for angle in range(0, 360, 45)
    )
    return f"""
    <g transform="translate({x} {y}) scale({size / 32})">
      <circle r="32" fill="#102339"/>
      <circle cy="-1" r="30" fill="url(#navy)"/>
      <circle r="23" fill="#be3643" stroke="#ffe5a2" stroke-width="3"/>
      <circle r="19" fill="#78273b"/>
      <g fill="#ff7660">{spokes}</g>
      <circle r="10" fill="url(#gold)"/>
      <circle cy="-1" r="4" fill="#ffedb9"/>
    </g>"""


def car_svg(key: str) -> str:
    c = CARS[key]
    holes = ''.join(
        f'<rect x="{x}" y="{WIN_Y}" width="{WIN_W}" height="{WIN_H}" rx="{WIN_R}" fill="black"/>'
        for x in WIN_X
    )
    frames = ''.join(f"""
      <rect x="{x-8}" y="{WIN_Y-6}" width="{WIN_W+16}" height="{WIN_H+18}" rx="26" fill="{c['dark']}"/>
      <rect x="{x-7}" y="{WIN_Y-7}" width="{WIN_W+14}" height="{WIN_H+14}" rx="25" fill="#fffae3"/>
      <rect x="{x-2}" y="{WIN_Y-2}" width="{WIN_W+4}" height="{WIN_H+4}" rx="21" fill="#24627b"/>
      <rect x="{x-8}" y="{WIN_Y+WIN_H+3}" width="{WIN_W+16}" height="8" rx="4" fill="url(#gold)"/>
    """ for x in WIN_X)
    wheels = ''.join(wheel(x, 225, 31) for x in (117, 188, 325, 396))
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{CAR_W}" height="{CAR_H}">
    <defs>
      {finishes()}
      {gradient('paint', c['light'], c['body'], c['body'], c['dark'])}
      <mask id="windows"><rect width="512" height="278" fill="white"/>{holes}</mask>
    </defs>
    <rect x="32" y="206" width="448" height="19" rx="8" fill="url(#navy)"/>
    <g mask="url(#windows)">
      <rect x="58" y="40" width="396" height="180" rx="27" fill="url(#paint)"/>
      <rect x="66" y="54" width="380" height="146" rx="18" fill="none" stroke="{c['trim']}" stroke-width="4"/>
      <rect x="56" y="197" width="400" height="23" rx="10" fill="url(#navy)"/>
      <rect x="55" y="192" width="402" height="11" rx="5" fill="url(#gold)"/>
      <rect x="51" y="45" width="410" height="16" rx="8" fill="#443154" opacity=".22"/>
      <rect x="48" y="11" width="416" height="42" rx="21" fill="url(#teal)"/>
      <rect x="65" y="16" width="382" height="7" rx="4" fill="#cbffed" opacity=".65"/>
      <rect x="49" y="43" width="414" height="9" rx="4" fill="url(#gold)"/>
      {frames}
    </g>
    {wheels}
    <rect x="218" y="207" width="76" height="24" rx="8" fill="url(#navy)"/>
    <path d="M227 215h58m-58 8h58" stroke="#7f9aaa" stroke-width="3"/>
    </svg>"""


def engine_svg() -> str:
    wheels = ''.join(wheel(x, 376 - r, r) for x, r in [(112, 56), (240, 56), (353, 38), (435, 38)])
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{ENGINE_W}" height="{ENGINE_H}">
    <defs>{finishes()}</defs>
    <!-- Copper bell, whistle and flared stack -->
    <rect x="118" y="32" width="54" height="74" rx="25" fill="url(#brass)"/>
    <path d="M218 146v-28q0-36 27-36t27 36v28" fill="url(#brass)"/>
    <rect x="213" y="129" width="64" height="15" rx="7" fill="url(#gold)"/>
    <path d="M299 137V91h20v46" fill="url(#brass)"/>
    <rect x="295" y="83" width="28" height="16" rx="7" fill="url(#gold)"/>
    <path d="M380 162V99l-17-40h93l-17 40v63" fill="url(#teal)"/>
    <rect x="354" y="40" width="111" height="29" rx="14" fill="url(#red)"/>
    <rect x="361" y="39" width="97" height="11" rx="5" fill="url(#gold)"/>
    <rect x="375" y="95" width="69" height="13" rx="6" fill="url(#gold)"/>
    <!-- Boiler and brass bands -->
    <rect x="128" y="142" width="339" height="151" rx="60" fill="url(#teal)"/>
    <rect x="184" y="156" width="248" height="14" rx="7" fill="#b4fcf1" opacity=".45"/>
    <rect x="227" y="141" width="17" height="149" rx="7" fill="url(#gold)"/>
    <rect x="364" y="141" width="17" height="149" rx="7" fill="url(#gold)"/>
    <rect x="431" y="140" width="36" height="151" rx="18" fill="url(#red)"/>
    <rect x="426" y="142" width="13" height="145" rx="6" fill="url(#gold)"/>
    <rect x="451" y="174" width="34" height="58" rx="13" fill="url(#gold)"/>
    <rect x="473" y="177" width="17" height="50" rx="8" fill="#fffad4"/>
    <circle cx="303" cy="211" r="47" fill="#102b46"/>
    <circle cx="303" cy="208" r="45" fill="url(#gold)"/>
    <circle cx="303" cy="208" r="36" fill="url(#red)"/>
    <path d="M303 180l8 17 19 3-14 14 4 19-17-10-17 10 4-19-14-14 19-3" fill="#fff6be" stroke="#ffe7a3" stroke-width="4" stroke-linejoin="round"/>
    <!-- Cab with arched glass and enamel pinstripes -->
    <rect x="39" y="66" width="161" height="215" rx="18" fill="url(#red)"/>
    <rect x="53" y="84" width="133" height="181" rx="14" fill="none" stroke="#ffc165" stroke-width="5"/>
    <path d="M70 204v-54a49 49 0 0 1 98 0v54Z" fill="url(#glass)" stroke="#ffefb6" stroke-width="10" stroke-linejoin="round"/>
    <path d="M82 159v-11q0-25 24-33" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".65"/>
    <path d="M119 105v100" stroke="#ffefb6" stroke-width="8"/>
    <rect x="63" y="201" width="112" height="12" rx="6" fill="url(#gold)"/>
    <path d="M84 236h70m-57 11h44" stroke="#ffcc75" stroke-width="6" stroke-linecap="round"/>
    <rect x="17" y="51" width="206" height="38" rx="19" fill="url(#teal)"/>
    <rect x="26" y="78" width="188" height="11" rx="5" fill="url(#gold)"/>
    <rect x="34" y="56" width="171" height="7" rx="4" fill="#bafff6" opacity=".62"/>
    <rect x="13" y="280" width="479" height="39" rx="12" fill="url(#navy)"/>
    <rect x="25" y="267" width="459" height="27" rx="12" fill="url(#red)"/>
    <rect x="29" y="267" width="451" height="8" rx="4" fill="#ffbc57"/>
    <path d="M459 304h19l31 63h-62" fill="url(#red)"/>
    {wheels}
    <rect x="86" y="332" width="170" height="14" rx="7" fill="url(#gold)"/>
    <circle cx="112" cy="339" r="9" fill="#fff3c2"/><circle cx="240" cy="339" r="9" fill="#fff3c2"/>
    </svg>"""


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

    # Keep the engine proportions when the hub, HUD and stickers use square icons.
    badge = REPO_ROOT / "public/assets/train/engine-badge.png"
    badge.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ["rsvg-convert", "-w", "256", "--page-width", "256", "--page-height", "256",
         "--top", "26", str(engine), "-o", str(badge)], check=True,
    )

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
