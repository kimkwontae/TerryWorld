#!/usr/bin/env python3
"""Build the TerriWorld family sprites from the 3D toy base people.

The base people are the existing Fluent/OpenRouter 3D toy assets. Terri uses
the Fluent Girl 3D head on the un-hooded person-baby body so she reads as a
preschooler with two side pigtails. Dad gets glasses and a 3:7 part, and Mom
gets a chef hat/apron for the cooking game.

    python tools/assetgen/characters.py
"""
from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parent.parent
SOURCE = REPO_ROOT / "public" / "assets" / "fluent"
OUT = REPO_ROOT / "public" / "assets" / "characters"


def make_terri() -> Image.Image:
    """A 3-year-old Terri: no hood, two side pigtails, yellow onesie.

    The body comes from person-baby (hood removed below the neck). The head is
    the Fluent girl 3D head, which gives a more preschooler face and visible
    side pigtails without the baby hood.
    """
    baby = Image.open(SOURCE / "person-baby.png").convert("RGBA")
    girl = Image.open(HERE / "sources" / "girl-light.png").convert("RGBA")

    body = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    body.alpha_composite(baby.crop((0, 252, 512, 512)), (0, 252))

    girl_content = girl.crop(girl.getbbox())
    scale = 0.98
    head = girl_content.resize(
        (round(girl_content.width * scale), round(girl_content.height * scale)),
        Image.LANCZOS,
    )

    out = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    neck = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    nd = ImageDraw.Draw(neck)
    nd.rounded_rectangle((224, 220, 288, 290), radius=26, fill=(244, 198, 171, 255))
    nd.rounded_rectangle((232, 250, 280, 292), radius=20, fill=(226, 175, 148, 255))
    out.alpha_composite(neck)
    out.alpha_composite(body)

    head_x = (512 - head.width) // 2
    head_y = 270 - head.height
    out.alpha_composite(head, (head_x, head_y))
    return out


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
