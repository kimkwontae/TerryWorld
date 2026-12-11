#!/usr/bin/env python3
"""Generate the four new hub/sticker icons as transparent 512px PNGs."""
from __future__ import annotations

import subprocess
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
OUT = REPO / "public" / "assets" / "fluent"
TMP = REPO / "public" / "assets" / "_icon_svg"

ICONS = {
    "cooking": """<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="pot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffa36e"/><stop offset="1" stop-color="#f26b38"/></linearGradient>
    <linearGradient id="lid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe0b8"/><stop offset="1" stop-color="#f5b56f"/></linearGradient>
  </defs>
  <ellipse cx="256" cy="430" rx="150" ry="24" fill="#50617d" opacity="0.12"/>
  <path d="M196 168 C176 126 216 108 196 68" stroke="#ffffff" stroke-width="18" stroke-linecap="round" fill="none" opacity="0.75"/>
  <path d="M256 176 C236 134 276 116 256 76" stroke="#ffffff" stroke-width="18" stroke-linecap="round" fill="none" opacity="0.75"/>
  <path d="M316 168 C296 126 336 108 316 68" stroke="#ffffff" stroke-width="18" stroke-linecap="round" fill="none" opacity="0.75"/>
  <rect x="78" y="300" width="56" height="34" rx="17" fill="#d9552c"/>
  <rect x="378" y="300" width="56" height="34" rx="17" fill="#d9552c"/>
  <rect x="104" y="236" width="304" height="164" rx="42" fill="url(#pot)"/>
  <rect x="118" y="252" width="276" height="34" rx="17" fill="#ffffff" opacity="0.20"/>
  <rect x="92" y="204" width="328" height="54" rx="27" fill="url(#lid)"/>
  <rect x="222" y="178" width="68" height="34" rx="17" fill="#f59e0b"/>
  <circle cx="226" cy="330" r="9" fill="#7c2d12"/>
  <circle cx="286" cy="330" r="9" fill="#7c2d12"/>
  <path d="M226 358 Q256 386 286 358" stroke="#7c2d12" stroke-width="10" stroke-linecap="round" fill="none"/>
  <circle cx="196" cy="350" r="13" fill="#ffc9b0" opacity="0.7"/>
  <circle cx="316" cy="350" r="13" fill="#ffc9b0" opacity="0.7"/>
</svg>""",
    "blocks": """<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a8f"/><stop offset="1" stop-color="#e8453c"/></linearGradient>
    <linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ecdf7"/><stop offset="1" stop-color="#3aa0e8"/></linearGradient>
    <linearGradient id="y" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe28a"/><stop offset="1" stop-color="#f5b93c"/></linearGradient>
  </defs>
  <ellipse cx="256" cy="432" rx="160" ry="26" fill="#50617d" opacity="0.14"/>
  <rect x="142" y="320" width="228" height="92" rx="22" fill="url(#r)"/>
  <rect x="158" y="332" width="196" height="18" rx="9" fill="#ffffff" opacity="0.28"/>
  <rect x="186" y="232" width="170" height="92" rx="22" fill="url(#b)"/>
  <rect x="200" y="244" width="142" height="18" rx="9" fill="#ffffff" opacity="0.28"/>
  <rect x="222" y="144" width="108" height="92" rx="22" fill="url(#y)"/>
  <rect x="234" y="156" width="84" height="18" rx="9" fill="#ffffff" opacity="0.3"/>
  <path d="M256 78 L268 108 L300 110 L276 130 L284 162 L256 144 L228 162 L236 130 L212 110 L244 108 Z" fill="#ffd166" stroke="#e0a52e" stroke-width="6" stroke-linejoin="round"/>
</svg>""",
    "drawing": """<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="pal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf5"/><stop offset="1" stop-color="#f6e6cf"/></linearGradient>
    <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0b57d"/><stop offset="1" stop-color="#b9824c"/></linearGradient>
  </defs>
  <ellipse cx="250" cy="430" rx="150" ry="22" fill="#50617d" opacity="0.12"/>
  <path d="M256 82 C132 82 68 192 102 300 C130 390 236 428 310 394 C366 368 356 320 316 306 C278 292 284 246 330 234 C398 216 420 142 362 108 C332 90 294 82 256 82 Z" fill="url(#pal)" stroke="#e2c9a8" stroke-width="10"/>
  <circle cx="170" cy="200" r="22" fill="#ef4444"/>
  <circle cx="146" cy="270" r="22" fill="#fb923c"/>
  <circle cx="172" cy="336" r="22" fill="#facc15"/>
  <circle cx="236" cy="376" r="22" fill="#4ade80"/>
  <circle cx="304" cy="360" r="22" fill="#60a5fa"/>
  <circle cx="340" cy="176" r="22" fill="#a78bfa"/>
  <g transform="rotate(38 370 300)">
    <rect x="352" y="250" width="30" height="150" rx="15" fill="url(#wood)"/>
    <rect x="348" y="392" width="38" height="26" rx="10" fill="#cbd5e1"/>
    <path d="M348 418 L386 418 L380 470 Q367 490 354 470 Z" fill="#f472b6"/>
  </g>
</svg>""",
    "music": """<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="base" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0b57d"/><stop offset="1" stop-color="#b9824c"/></linearGradient>
  </defs>
  <ellipse cx="256" cy="430" rx="150" ry="24" fill="#50617d" opacity="0.12"/>
  <rect x="110" y="360" width="292" height="46" rx="22" fill="url(#base)"/>
  <rect x="110" y="360" width="292" height="16" rx="8" fill="#ffffff" opacity="0.22"/>
  <g>
    <rect x="132" y="230" width="42" height="140" rx="18" fill="#ef4444"/>
    <rect x="188" y="204" width="42" height="166" rx="18" fill="#fb923c"/>
    <rect x="244" y="178" width="42" height="192" rx="18" fill="#facc15"/>
    <rect x="300" y="204" width="42" height="166" rx="18" fill="#4ade80"/>
    <rect x="356" y="230" width="42" height="140" rx="18" fill="#60a5fa"/>
  </g>
  <rect x="132" y="236" width="42" height="14" rx="7" fill="#ffffff" opacity="0.35"/>
  <rect x="188" y="210" width="42" height="14" rx="7" fill="#ffffff" opacity="0.35"/>
  <rect x="244" y="184" width="42" height="14" rx="7" fill="#ffffff" opacity="0.35"/>
  <rect x="300" y="210" width="42" height="14" rx="7" fill="#ffffff" opacity="0.35"/>
  <rect x="356" y="236" width="42" height="14" rx="7" fill="#ffffff" opacity="0.35"/>
  <g transform="rotate(-28 300 330)">
    <rect x="292" y="250" width="16" height="150" rx="8" fill="url(#base)"/>
    <circle cx="300" cy="404" r="20" fill="#f472b6"/>
  </g>
  <g transform="rotate(24 230 330)">
    <rect x="222" y="250" width="16" height="150" rx="8" fill="url(#base)"/>
    <circle cx="230" cy="404" r="20" fill="#60a5fa"/>
  </g>
</svg>""",
}

def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    TMP.mkdir(parents=True, exist_ok=True)
    for key, svg in ICONS.items():
        source = TMP / f"icon-{key}.svg"
        source.write_text(svg, encoding="utf-8")
        target = OUT / f"icon-{key}.png"
        subprocess.run(
            ["rsvg-convert", "-w", "512", "-h", "512", str(source), "-o", str(target)],
            check=True,
        )
        print("wrote", target)

if __name__ == "__main__":
    main()
