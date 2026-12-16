#!/usr/bin/env python3
"""Build the TerriWorld family sprites from the 3D toy base people.

The base people are the existing Fluent/OpenRouter 3D toy assets. Terri uses
the Fluent Girl 3D head on the un-hooded person-baby body so she reads as a
preschooler with two side pigtails. Dad gets glasses and a 3:7 part, and Mom
gets a chef hat/apron for the cooking game.

    python tools/assetgen/characters.py
"""
from __future__ import annotations

import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parent.parent
SOURCE = REPO_ROOT / "public" / "assets" / "fluent"
OUT = REPO_ROOT / "public" / "assets" / "characters"


def _recolor_onesie(body: Image.Image) -> Image.Image:
    """Shift the yellow onesie to the coral sweatshirt color from the reference."""
    hsv = np.asarray(body.convert("HSV")).copy()
    rgb = np.asarray(body).copy()
    yellow = (hsv[..., 1] > 120) & (hsv[..., 0] >= 20) & (rgb[..., 3] > 20)
    hsv[..., 0][yellow] = 6
    hsv[..., 1][yellow] = np.clip(hsv[..., 1][yellow] * 0.72, 0, 255)
    hsv[..., 2][yellow] = np.clip(hsv[..., 2][yellow] * 1.02, 0, 255)
    out = Image.fromarray(hsv, "HSV").convert("RGBA")
    out.putalpha(Image.fromarray(rgb[..., 3]))
    return out


def _make_terri_head(girl: Image.Image) -> Image.Image:
    """Give the Fluent girl straight bangs, rosy cheeks, and dark hair."""
    head = girl.resize((512, 512), Image.LANCZOS)
    arr = np.asarray(head).copy()
    alpha = arr[..., 3]

    shape = Image.new("L", (512, 512), 0)
    sd = ImageDraw.Draw(shape)
    points = [
        (58, 55), (454, 55), (454, 150), (438, 175), (408, 190),
        (360, 199), (256, 203), (152, 199), (104, 190), (74, 175),
        (58, 150),
    ]
    sd.polygon(points, fill=255)
    sd.ellipse((58, 55, 100, 97), fill=255)
    sd.ellipse((412, 55, 454, 97), fill=255)
    for x in (120, 160, 200, 240, 280, 320, 360, 395):
        sd.polygon([(x - 10, 196), (x + 10, 196), (x + 2, 207), (x - 4, 204)], fill=255)
    shape = shape.filter(ImageFilter.GaussianBlur(1.6))
    shape_np = np.asarray(shape).astype(np.float32) / 255.0

    y = np.arange(512)[:, None]
    fade = np.clip((y - 55) / 50.0, 0, 1)
    mask = (shape_np * fade * (alpha > 20)).astype(np.float32)
    top = np.array([60, 56, 58], dtype=np.float32)
    bottom = np.array([38, 35, 37], dtype=np.float32)
    t = np.clip((y - 55) / 148.0, 0, 1)
    color = top[None, None, :] * (1 - t[..., None]) + bottom[None, None, :] * t[..., None]

    highlight = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    hd = ImageDraw.Draw(highlight)
    hd.ellipse((160, 70, 330, 105), fill=(95, 90, 92, 80))
    hd.ellipse((120, 90, 210, 130), fill=(78, 74, 76, 50))
    highlight = highlight.filter(ImageFilter.GaussianBlur(12))
    hl_np = np.asarray(highlight).astype(np.float32)

    strands = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    std = ImageDraw.Draw(strands)
    for x in (130, 170, 210, 250, 290, 330, 370, 405):
        std.line([(x, 78), (x - 2, 125), (x + 3, 198)], fill=(24, 22, 23, 100), width=3)
        std.line([(x + 9, 78), (x + 8, 125), (x + 11, 198)], fill=(82, 78, 80, 60), width=2)
    strands = strands.filter(ImageFilter.GaussianBlur(1.0))
    st_np = np.asarray(strands).astype(np.float32)

    hl_a = (hl_np[..., 3:4] / 255.0) * 0.45
    color = color * (1 - hl_a) + hl_np[..., :3] * hl_a
    st_a = (st_np[..., 3:4] / 255.0) * 0.5
    color = color * (1 - st_a) + st_np[..., :3] * st_a

    out = arr.copy()
    a3 = mask[..., None]
    out[..., :3] = (arr[..., :3].astype(np.float32) * (1 - a3) + color * a3).astype(np.uint8)
    out[..., 3] = (arr[..., 3].astype(np.float32) * (1 - mask) + 255 * mask).astype(np.uint8)
    head = Image.fromarray(out, "RGBA")

    skin = (
        (alpha > 32)
        & (arr[..., 0].astype(int) > 185)
        & (arr[..., 1].astype(int) > 125)
        & (arr[..., 2].astype(int) > 105)
    )
    shadow = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    shd = ImageDraw.Draw(shadow)
    shd.rounded_rectangle((110, 198, 402, 214), radius=8, fill=(60, 35, 30, 32))
    shadow = shadow.filter(ImageFilter.GaussianBlur(7))
    sh_np = np.asarray(shadow).copy()
    sh_np[~skin, 3] = 0
    head = Image.alpha_composite(head, Image.fromarray(sh_np, "RGBA"))

    blush = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    bd = ImageDraw.Draw(blush)
    bd.ellipse((150, 305, 222, 368), fill=(255, 120, 130, 46))
    bd.ellipse((290, 305, 362, 368), fill=(255, 120, 130, 46))
    blush = blush.filter(ImageFilter.GaussianBlur(13))
    return Image.alpha_composite(head, blush)


def _draw_chest_emblem(out: Image.Image) -> None:
    """Small bear + pink flower print echoing the reference sweatshirt."""
    emblem = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    ed = ImageDraw.Draw(emblem)
    cx, cy = 208, 322
    ed.ellipse((cx - 29, cy - 29, cx + 29, cy + 29), fill=(255, 236, 220, 245))
    ed.ellipse((cx - 29, cy - 29, cx + 29, cy + 29), outline=(255, 255, 255, 220), width=2)
    for ex in (cx - 15, cx + 15):
        ed.ellipse((ex - 10, cy - 26, ex + 10, cy - 6), fill=(184, 120, 62, 255))
        ed.ellipse((ex - 5, cy - 21, ex + 5, cy - 11), fill=(238, 184, 128, 255))
    ed.ellipse((cx - 21, cy - 18, cx + 21, cy + 22), fill=(201, 138, 75, 255))
    ed.ellipse((cx - 12, cy + 2, cx + 12, cy + 18), fill=(247, 217, 173, 255))
    ed.arc((cx - 16, cy - 7, cx - 4, cy + 5), 200, 340, fill=(84, 49, 28, 255), width=2)
    ed.arc((cx + 4, cy - 7, cx + 16, cy + 5), 200, 340, fill=(84, 49, 28, 255), width=2)
    ed.ellipse((cx - 3, cy + 5, cx + 3, cy + 10), fill=(84, 49, 28, 255))
    ed.arc((cx - 6, cy + 9, cx + 6, cy + 16), 20, 160, fill=(84, 49, 28, 255), width=2)
    fx, fy = cx - 17, cy - 20
    for angle in range(0, 360, 72):
        px = fx + math.cos(math.radians(angle)) * 5
        py = fy + math.sin(math.radians(angle)) * 5
        ed.ellipse((px - 4, py - 4, px + 4, py + 4), fill=(244, 114, 182, 255))
    ed.ellipse((fx - 2.5, fy - 2.5, fx + 2.5, fy + 2.5), fill=(253, 224, 71, 255))
    out.alpha_composite(emblem)


def make_terri() -> Image.Image:
    """3-year-old Terri with straight bangs, side pigtails, and coral outfit.

    Inspired by the child's photo: straight dark fringe, two side pigtails,
    rosy cheeks, a coral sweatshirt, and a small bear/flower chest print.
    """
    baby = Image.open(SOURCE / "person-baby.png").convert("RGBA")
    girl = Image.open(HERE / "sources" / "girl-light.png").convert("RGBA")

    body = _recolor_onesie(baby.crop((0, 252, 512, 512)))
    head = _make_terri_head(girl)
    head_content = head.crop(head.getbbox())
    scale = 0.49
    head_small = head_content.resize(
        (round(head_content.width * scale), round(head_content.height * scale)),
        Image.LANCZOS,
    )

    out = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    neck = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    nd = ImageDraw.Draw(neck)
    nd.rounded_rectangle((224, 220, 288, 290), radius=26, fill=(244, 198, 171, 255))
    nd.rounded_rectangle((232, 250, 280, 292), radius=20, fill=(226, 175, 148, 255))
    out.alpha_composite(neck)
    out.alpha_composite(body, (0, 252))
    _draw_chest_emblem(out)

    head_x = (512 - head_small.width) // 2
    head_y = 270 - head_small.height
    out.alpha_composite(head_small, (head_x, head_y))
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


def _clean_mom_dress(base: Image.Image) -> Image.Image:
    """Rebuild mom's skirt where the source sprite had transparent breaks."""
    scale = 4
    skirt_mask = Image.new("L", (512 * scale, 512 * scale), 0)
    md = ImageDraw.Draw(skirt_mask)
    points = [
        (215, 292), (305, 292), (322, 330), (334, 370), (343, 430),
        (351, 470), (347, 483), (325, 490), (256, 492), (187, 490),
        (165, 483), (161, 470), (170, 430), (180, 370), (190, 330),
    ]
    md.polygon([(x * scale, y * scale) for x, y in points], fill=255)
    md.ellipse((161 * scale, 452 * scale, 351 * scale, 492 * scale), fill=255)
    skirt_mask = skirt_mask.resize((512, 512), Image.LANCZOS)

    top = np.array([248, 116, 179], dtype=np.float32)
    bottom = np.array([251, 164, 202], dtype=np.float32)
    gradient = np.zeros((512, 512, 4), dtype=np.float32)
    for y in range(512):
        t = max(0, min(1, (y - 290) / 200))
        gradient[y, :, :3] = top * (1 - t) + bottom * t
        gradient[y, :, 3] = 255
    skirt = Image.fromarray(gradient.astype("uint8"), "RGBA")
    skirt.putalpha(skirt_mask)

    highlight = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    hd = ImageDraw.Draw(highlight)
    hd.ellipse((185, 345, 265, 465), fill=(255, 255, 255, 70))
    highlight = highlight.filter(ImageFilter.GaussianBlur(22))
    hl_a = np.asarray(highlight)[..., 3:4].astype(np.float32) / 255.0
    skirt_arr = np.asarray(skirt).astype(np.float32)
    skirt_arr[..., :3] = (
        skirt_arr[..., :3] * (1 - hl_a * 0.5)
        + np.asarray(highlight)[..., :3] * hl_a * 0.5
    )
    skirt = Image.fromarray(np.clip(skirt_arr, 0, 255).astype("uint8"), "RGBA")
    skirt.putalpha(skirt_mask)

    shadow = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.ellipse((285, 345, 370, 495), fill=(180, 45, 110, 48))
    sd.ellipse((165, 465, 355, 505), fill=(170, 40, 100, 55))
    shadow = shadow.filter(ImageFilter.GaussianBlur(18))
    sh_a = np.asarray(shadow)[..., 3:4].astype(np.float32) / 255.0
    skirt_arr = np.asarray(skirt).astype(np.float32)
    skirt_arr[..., :3] = (
        skirt_arr[..., :3] * (1 - sh_a * 0.55)
        + np.asarray(shadow)[..., :3] * sh_a * 0.55
    )
    skirt = Image.fromarray(np.clip(skirt_arr, 0, 255).astype("uint8"), "RGBA")
    skirt.putalpha(skirt_mask)

    folds = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    fd = ImageDraw.Draw(folds)
    fd.line([(232, 338), (220, 380), (210, 440), (205, 482)], fill=(230, 90, 150, 55), width=4)
    fd.line([(255, 340), (255, 390), (258, 450), (260, 486)], fill=(230, 90, 150, 35), width=4)
    fd.line([(282, 338), (296, 385), (308, 445), (315, 482)], fill=(255, 220, 235, 45), width=4)
    folds = folds.filter(ImageFilter.GaussianBlur(3))
    folds_np = np.asarray(folds).copy()
    folds_np[skirt_mask == 0, 3] = 0
    skirt = Image.alpha_composite(skirt, Image.fromarray(folds_np, "RGBA"))

    clean = skirt.copy()
    original = np.asarray(base).copy()
    r = original[..., 0].astype(int)
    g = original[..., 1].astype(int)
    b = original[..., 2].astype(int)
    a = original[..., 3]
    yy = np.arange(512)[:, None]
    skin = (a > 20) & (r > 180) & (g > 125) & (b > 95) & (g > b)
    keep = (a > 20) & ((yy < 342) | skin)
    kept = original.copy()
    kept[~keep, 3] = 0
    return Image.alpha_composite(clean, Image.fromarray(kept, "RGBA"))


def make_mom() -> Image.Image:
    return _clean_mom_dress(Image.open(SOURCE / "person-mom.png").convert("RGBA"))


def make_mom_chef() -> Image.Image:
    base = make_mom()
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
