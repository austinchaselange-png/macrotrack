"""Renders the MacroTrack app icon (2026-10-20 redesign) with PIL.

The icon follows the same visual language as the Things 3 Windows client's
icon (a bright gradient squircle with a soft white, shadowed object and a dark
slate glyph) without borrowing its subject: MacroTrack's object, like
Chrono's sibling: a white plate with a three-colour macro ring (protein,
carbs, fat) and a slate fork, on a fresh green tile.

Outputs, next to this script:
  chrono-icon-1024.png, chrono-mark.png (512), chrono.ico (16-256),
  and preview.png (sizes on dark and light backgrounds).
"""
import math
import os
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
S = 2048  # working size; downsampled for anti-aliasing
k = S / 1024


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(len(a)))


def hexc(h, a=255):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def vgradient(size, top, bottom):
    w, h = size
    g = Image.new('RGBA', (1, h))
    for y in range(h):
        g.putpixel((0, y), lerp(top, bottom, y / max(1, h - 1)))
    return g.resize((w, h))


def rounded_mask(box, r):
    m = Image.new('L', (S, S), 0)
    ImageDraw.Draw(m).rounded_rectangle([v * k for v in box], radius=r * k, fill=255)
    return m


def circle_mask(cx, cy, r):
    m = Image.new('L', (S, S), 0)
    ImageDraw.Draw(m).ellipse([(cx - r) * k, (cy - r) * k, (cx + r) * k, (cy + r) * k], fill=255)
    return m


def arc_layer(cx, cy, r, width, a0, a1, top, bottom):
    """A round-capped arc (angles in degrees, 0 = 12 o'clock, clockwise) with a gradient."""
    m = Image.new('L', (S, S), 0)
    d = ImageDraw.Draw(m)
    box = [(cx - r) * k, (cy - r) * k, (cx + r) * k, (cy + r) * k]
    d.arc(box, start=a0 - 90, end=a1 - 90, fill=255, width=round(width * k))
    for a in (a0, a1):
        x = cx + r * math.sin(math.radians(a))
        y = cy - r * math.cos(math.radians(a))
        d.ellipse([(x - width / 2) * k, (y - width / 2) * k, (x + width / 2) * k, (y + width / 2) * k], fill=255)
    fill = vgradient((S, S), top, bottom)
    out = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    out.paste(fill, (0, 0), m)
    return out


def line(d, p0, p1, width, color):
    d.line([p0[0] * k, p0[1] * k, p1[0] * k, p1[1] * k], fill=color, width=round(width * k))
    for x, y in (p0, p1):
        d.ellipse([(x - width / 2) * k, (y - width / 2) * k, (x + width / 2) * k, (y + width / 2) * k], fill=color)


def render():
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))

    # Tile: fresh green squircle with a soft top glow and a hairline highlight.
    tile = rounded_mask((40, 40, 984, 984), 212)
    img.paste(vgradient((S, S), hexc('#5fe08a'), hexc('#16a35a')), (0, 0), tile)
    glow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([-200 * k, -520 * k, 1224 * k, 520 * k], fill=(255, 255, 255, 70))
    glow = glow.filter(ImageFilter.GaussianBlur(120 * k))
    clipped = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    clipped.paste(glow, (0, 0), tile)
    img = Image.alpha_composite(img, clipped)
    edge = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(edge).rounded_rectangle([42 * k, 42 * k, 982 * k, 982 * k], radius=210 * k, outline=(255, 255, 255, 48), width=round(3 * k))
    img = Image.alpha_composite(img, edge)

    cx, cy, R = 512, 532, 334

    shadow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).ellipse([(cx - R) * k, (cy - R + 30) * k, (cx + R) * k, (cy + R + 30) * k], fill=(0, 70, 30, 110))
    shadow = shadow.filter(ImageFilter.GaussianBlur(34 * k))
    sclip = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    sclip.paste(shadow, (0, 0), tile)
    img = Image.alpha_composite(img, sclip)

    # Plate: white rim with a slightly recessed well.
    face = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    face.paste(vgradient((S, S), hexc('#ffffff'), hexc('#e6e9f0')), (0, 0), circle_mask(cx, cy, R))
    img = Image.alpha_composite(img, face)
    well = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    well.paste(vgradient((S, S), hexc('#eef1f5'), hexc('#ffffff')), (0, 0), circle_mask(cx, cy, 218))
    img = Image.alpha_composite(img, well)

    # Macro ring: protein, carbs, fat, with small gaps between segments.
    r, w = 264, 50
    for a0, a1, top, bottom in ((8, 112, '#ff7a8a', '#ff4d64'), (128, 232, '#ffc65c', '#ffa62e'), (248, 352, '#62a8ff', '#2f86ff')):
        img = Image.alpha_composite(img, arc_layer(cx, cy, r, w, a0, a1, hexc(top), hexc(bottom)))

    # Fork, slate, with a soft shadow so it sits on the plate.
    fork = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(fork)
    slate = hexc('#2c3240')
    for x in (cx - 52, cx, cx + 52):
        line(d, (x, cy - 150), (x, cy - 56), 28, slate)
    d.rounded_rectangle([(cx - 66) * k, (cy - 70) * k, (cx + 66) * k, (cy - 4) * k], radius=46 * k, fill=slate)
    d.polygon([((cx - 66) * k, (cy - 36) * k), ((cx + 66) * k, (cy - 36) * k), ((cx + 24) * k, (cy + 26) * k), ((cx - 24) * k, (cy + 26) * k)], fill=slate)
    line(d, (cx, cy + 10), (cx, cy + 168), 42, slate)
    fs = Image.new('RGBA', (S, S), (27, 32, 48, 0))
    fs.putalpha(fork.split()[3].point(lambda v: v * 0.28))
    fs = fs.transform((S, S), Image.AFFINE, (1, 0, 0, 0, 1, -8 * k)).filter(ImageFilter.GaussianBlur(7 * k))
    img = Image.alpha_composite(img, fs)
    img = Image.alpha_composite(img, fork)
    return img.resize((1024, 1024), Image.LANCZOS)

def main():
    big = render()
    big.save(os.path.join(HERE, 'icon-1024.png'))
    big.resize((512, 512), Image.LANCZOS).save(os.path.join(HERE, 'icon.png'))
    sizes = [16, 20, 24, 32, 40, 48, 64, 128, 256]
    big.resize((256, 256), Image.LANCZOS).save(os.path.join(HERE, 'icon.ico'), sizes=[(s, s) for s in sizes])
    # Preview strip on Things' dark and light window colours.
    prev = Image.new('RGBA', (760, 330), hexc('#1e1e1e'))
    ImageDraw.Draw(prev).rectangle([0, 165, 760, 330], fill=hexc('#f5f5f7'))
    x = 16
    for s in (128, 64, 32, 20):
        icon = big.resize((s, s), Image.LANCZOS)
        prev.alpha_composite(icon, (x, 150 - s))
        prev.alpha_composite(icon, (x, 315 - s))
        x += s + 30
    prev.save(os.path.join(HERE, 'preview.png'))
    print('written')


if __name__ == '__main__':
    main()
