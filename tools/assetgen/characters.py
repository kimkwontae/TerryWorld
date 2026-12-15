#!/usr/bin/env python3
"""Build the TerriWorld family sprites from the 3D toy base people.

The base people are the existing Fluent/OpenRouter 3D toy assets. This script
only adds the family-specific details (Terri's pigtails, Dad's glasses and 3:7
part, Mom's chef hat/apron) so the result keeps the same soft 3D lighting.

    python tools/assetgen/characters.py
"""
from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parent.parent
SOURCE = REPO_ROOT / "public" / "assets" / "fluent"
OUT = REPO_ROOT / "public" / "assets" / "characters"


def vertical_gradient(size: tuple[int, int], top: tuple[int, int, int, int], bottom: tuple[int, int, int, int]) -> Image.Image:
    width, height = size
    array = np.zeros((height, width, 4), dtype=np.float32)
    top_color = np.array(top, dtype=np.float32)
    bottom_color = np.array(bottom, dtype=np.float32)
    for y in range(height):
        t = y / max(1, height - 1)
        array[y, :, :3] = top_color[:3] * (1 - t) + bottom_color[:3] * t
        array[y, :, 3] = 255
    return Image.fromarray(array.astype("uint8"), "RGBA")


def make_pigtail(side: str) -> Image.Image:
    width, height, scale = 120, 210, 4
    mask = Image.new("L", (width * scale, height * scale), 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse((45 * scale, 12 * scale, 85 * scale, 65 * scale), fill=255)
    draw.ellipse((30 * scale, 42 * scale, 102 * scale, 145 * scale), fill=255)
    draw.ellipse((22 * scale, 105 * scale, 106 * scale, 200 * scale), fill=255)
    mask = mask.resize((width, height), Image.LANCZOS)

    hair = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    hair.paste(vertical_gradient((width, height), (172, 104, 62, 255), (82, 42, 24, 255)), (0, 0), mask)

    highlight = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    hd = ImageDraw.Draw(highlight)
    hd.ellipse((43, 55, 78, 160), fill=(225, 160, 110, 115))
    hd.ellipse((52, 22, 80, 70), fill=(235, 175, 125, 85))
    highlight = highlight.filter(ImageFilter.GaussianBlur(7))
    highlight = Image.composite(highlight, Image.new("RGBA", (width, height), (0, 0, 0, 0)), mask)
    hair = Image.alpha_composite(hair, highlight)

    shadow = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    if side == "left":
        sd.ellipse((-6, 45, 33, 190), fill=(55, 25, 12, 110))
    else:
        sd.ellipse((87, 45, 126, 190), fill=(55, 25, 12, 110))
    shadow = shadow.filter(ImageFilter.GaussianBlur(10))
    shadow = Image.composite(shadow, Image.new("RGBA", (width, height), (0, 0, 0, 0)), mask)
    hair = Image.alpha_composite(hair, shadow)

    strands = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    sd = ImageDraw.Draw(strands)
    for x in (48, 65, 82):
        sd.arc((x - 15, 60, x + 15, 175), 280, 80, fill=(210, 145, 100, 80), width=2)
    strands = strands.filter(ImageFilter.GaussianBlur(0.8))
    strands = Image.composite(strands, Image.new("RGBA", (width, height), (0, 0, 0, 0)), mask)
    return Image.alpha_composite(hair, strands)


def draw_bow(draw: ImageDraw.ImageDraw, x: int, y: int, scale: float = 1.0) -> None:
    draw.ellipse((x - 20 * scale, y - 11 * scale, x - 2 * scale, y + 11 * scale), fill=(244, 114, 182, 255))
    draw.ellipse((x + 2 * scale, y - 11 * scale, x + 20 * scale, y + 11 * scale), fill=(244, 114, 182, 255))
    draw.ellipse((x - 7 * scale, y - 7 * scale, x + 7 * scale, y + 7 * scale), fill=(255, 150, 200, 255))
    draw.polygon([(x, y + 4 * scale), (x - 10 * scale, y + 26 * scale), (x - 2 * scale, y + 24 * scale)], fill=(244, 114, 182, 255))
    draw.polygon([(x, y + 4 * scale), (x + 10 * scale, y + 26 * scale), (x + 2 * scale, y + 24 * scale)], fill=(244, 114, 182, 255))


def make_terri() -> Image.Image:
    base = Image.open(SOURCE / "person-baby.png").convert("RGBA")
    left = make_pigtail("left")
    right = make_pigtail("right").transpose(Image.FLIP_LEFT_RIGHT)
    under = Image.new("RGBA", base.size, (0, 0, 0, 0))
    under.alpha_composite(left, (70, 145))
    under.alpha_composite(right, (322, 145))

    shadow = Image.new("RGBA", base.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.ellipse((85, 200, 190, 350), fill=(70, 35, 15, 35))
    sd.ellipse((322, 200, 427, 350), fill=(70, 35, 15, 35))
    shadow = shadow.filter(ImageFilter.GaussianBlur(12))

    out = Image.alpha_composite(shadow, under)
    out = Image.alpha_composite(out, base)

    bows = Image.new("RGBA", base.size, (0, 0, 0, 0))
    bd = ImageDraw.Draw(bows)
    draw_bow(bd, 145, 190, 0.9)
    draw_bow(bd, 367, 190, 0.9)
    return Image.alpha_composite(out, bows)


def make_dad() -> Image.Image:
    base = Image.open(SOURCE / "person-dad.png").convert("RGBA")
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))

    part = Image.new("RGBA", base.size, (0, 0, 0, 0))
    pd = ImageDraw.Draw(part)
    pd.line([(225, 30), (221, 48), (219, 68), (223, 88)], fill=(210, 155, 125, 95), width=3, joint="curve")
    pd.line([(228, 32), (225, 50), (223, 70), (228, 90)], fill=(110, 55, 35, 65), width=4, joint="curve")
    part = part.filter(ImageFilter.GaussianBlur(1.1))
    layer = Image.alpha_composite(layer, part)

    shadow = Image.new("RGBA", base.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.ellipse((176, 86, 242, 144), fill=(40, 25, 25, 50))
    sd.ellipse((248, 86, 314, 144), fill=(40, 25, 25, 50))
    shadow = shadow.filter(ImageFilter.GaussianBlur(6))
    layer = Image.alpha_composite(layer, shadow)

    draw = ImageDraw.Draw(layer)
    for cx in (209, 281):
        draw.ellipse((cx - 30, 82, cx + 30, 142), fill=(190, 230, 255, 36))
        draw.ellipse((cx - 30, 82, cx + 30, 142), outline=(47, 38, 34, 255), width=5)
        draw.arc((cx - 26, 86, cx + 26, 138), 200, 330, fill=(255, 255, 255, 150), width=2)
        draw.arc((cx - 22, 90, cx + 4, 122), 200, 300, fill=(255, 255, 255, 100), width=4)
    draw.arc((233, 100, 257, 122), 200, 340, fill=(47, 38, 34, 255), width=4)
    draw.line([(179, 108), (168, 114), (163, 122)], fill=(47, 38, 34, 255), width=4)
    draw.line([(311, 108), (322, 114), (327, 122)], fill=(47, 38, 34, 255), width=4)
    draw.arc((199, 96, 219, 124), 20, 160, fill=(255, 255, 255, 80), width=2)
    draw.arc((271, 96, 291, 124), 20, 160, fill=(255, 255, 255, 80), width=2)
    return Image.alpha_composite(base, layer)


def make_mom() -> Image.Image:
    return Image.open(SOURCE / "person-mom.png").convert("RGBA")


def make_mom_chef() -> Image.Image:
    base = Image.open(SOURCE / "person-mom.png").convert("RGBA")
    chef = Image.open(SOURCE / "person-chef.png").convert("RGBA")

    hat = chef.crop((150, 0, 365, 120))
    hat = hat.crop(hat.getbbox())
    hat = hat.resize((round(hat.width * 1.35), round(hat.height * 0.95)), Image.LANCZOS)

    out = base.copy()
    shadow = Image.new("RGBA", out.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.ellipse((150, 55, 365, 115), fill=(40, 50, 70, 45))
    shadow = shadow.filter(ImageFilter.GaussianBlur(8))
    out = Image.alpha_composite(out, shadow)
    out.alpha_composite(hat, ((512 - hat.width) // 2, 0))

    apron = Image.new("RGBA", out.size, (0, 0, 0, 0))
    ad = ImageDraw.Draw(apron)
    ad.rounded_rectangle((214, 258, 300, 350), radius=18, fill=(250, 252, 255, 255))
    ad.rounded_rectangle((220, 238, 232, 270), radius=6, fill=(245, 249, 255, 255))
    ad.rounded_rectangle((282, 238, 294, 270), radius=6, fill=(245, 249, 255, 255))
    ad.polygon([(214, 338), (300, 338), (342, 475), (172, 475)], fill=(250, 252, 255, 255))
    ad.rounded_rectangle((172, 450, 342, 485), radius=18, fill=(250, 252, 255, 255))
    ad.rounded_rectangle((205, 330, 309, 354), radius=10, fill=(245, 249, 255, 255))
    ad.line([(210, 342), (304, 342)], fill=(210, 222, 238, 180), width=2)
    ad.polygon([(214, 338), (226, 338), (188, 475), (172, 475)], fill=(222, 232, 244, 100))
    ad.polygon([(288, 338), (300, 338), (342, 475), (326, 475)], fill=(222, 232, 244, 100))
    ad.rounded_rectangle((226, 382, 288, 438), radius=12, fill=(255, 255, 255, 255))
    ad.rounded_rectangle((226, 382, 288, 438), radius=12, outline=(205, 218, 235, 220), width=3)
    ad.ellipse((244, 394, 258, 406), fill=(244, 114, 182, 255))
    ad.ellipse((256, 394, 270, 406), fill=(244, 114, 182, 255))
    ad.polygon([(242, 402), (272, 402), (257, 420)], fill=(244, 114, 182, 255))
    ad.line([(226, 270), (226, 330)], fill=(255, 255, 255, 180), width=4)
    return Image.alpha_composite(out, apron)


def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    images = {
        "terri.png": make_terri(),
        "dad.png": make_dad(),
        "mom.png": make_mom(),
        "mom-chef.png": make_mom_chef(),
    }
    for name, image in images.items():
        image.save(OUT / name)
        print("wrote", OUT / name)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
