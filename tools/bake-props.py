"""Bake original tileable material fields and prop atlases. Requires numpy, Pillow.
Run from the repository root. Input is seeded noise and vector engraving masks.
"""

import os
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

out = Path("docs/assets")
rng = np.random.default_rng(1762)
font = os.getenv("PROP_SERIF", "/System/Library/Fonts/Supplemental/Georgia.ttf")
clip = lambda a: np.clip(a, 0, 1)
sin, cos, pi = np.sin, np.cos, np.pi


def grid(w, h):
    global X, Y, W, H
    W, H = w, h
    Y, X = np.mgrid[:h, :w].astype("f")


def noise(x, y=None):
    # Periodic lattices, with the same phase on opposite sides of a tile.
    y = y or x
    t = rng.standard_normal((y, x)).astype("f")
    u, v = X * (x / W), Y * (y / H)
    a, b = u.astype(int), v.astype(int)
    u, v = u - a, v - b
    u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    interp = lambda j: t[j, a] * (1 - u) + t[j, (a + 1) % x] * u
    return interp(b) * (1 - v) + interp((b + 1) % y) * v


def blur(a, n=1):
    for _ in range(n):
        for axis in (0, 1):
            a = 0.5 * a + 0.25 * (np.roll(a, 1, axis) + np.roll(a, -1, axis))
    return a


def mask():
    return Image.new("L", (W, H))


def text(d, x, y, s, size, anchor="mm"):
    d.text((x, y), s, 255, font=ImageFont.truetype(font, size), anchor=anchor)


def field(canvas):
    return np.asarray(canvas, dtype="f") / 255


def mix(a, b, f):
    return a + (np.asarray(b) - a) * clip(f)[:, :, None]


def save(name, color, height, rough, metal=0, ao=1):
    # Tangent-space +Y points toward the top of the baked tile. Pack occlusion,
    # roughness and metallic into the channels used by MeshStandardMaterial.
    dx, dy = [0.5 * (np.roll(height, -1, i) - np.roll(height, 1, i)) for i in (1, 0)]
    normals = np.stack((-dx, dy, np.ones_like(dx)), axis=-1)
    normals *= 0.5 / np.linalg.norm(normals, axis=-1, keepdims=True)
    occ = clip(ao - 0.24 * np.maximum(0, blur(height, 6) - height))
    orm = np.stack(np.broadcast_arrays(occ, rough, metal), axis=-1)
    for suffix, a, q in [("", color / 255, 85), ("-n", normals + 0.5, 87), ("-orm", orm, 73)]:
        img = Image.fromarray((255 * clip(a) + 0.5).astype("uint8"))
        for root, factor in [(out, 1), (out / "mobile", 2)]:
            img.resize((W // factor, H // factor), Image.Resampling.LANCZOS).save(
                root / ("prop-" + name + suffix + ".webp"), quality=q, method=5
            )


def stone(inscribed):
    size = 1024 if inscribed else 512
    grid(size, size)
    k = W // 512
    broad = noise(5 * k) + 0.5 * noise(13 * k) + 0.3 * noise(29 * k)
    flakes = noise(63 * k) + 0.7 * noise(121 * k) + 0.52 * noise(230 * k)
    sand = noise(W)
    pits = clip(-flakes - 0.55 * sand - 1.17)
    grain = 1.03 * broad + 0.38 * flakes + 0.19 * sand
    damp = noise(18 * k, 4 * k) + 0.28 * noise(87 * k, 7 * k)
    stain = clip(0.46 * broad + 0.38 * damp + 0.15 * flakes - 0.16)
    cracks = mask()
    d = ImageDraw.Draw(cracks)
    for _ in range(12 * k * k):
        x, y = rng.uniform(0, W, 2)
        a = rng.uniform(-2, 2)
        for j in range(17):
            p = (x, y)
            x += rng.normal(4 * cos(a), 3)
            y += rng.normal(5 * sin(a), 4)
            if min(x, y, W - x, H - y) < 4:
                break
            d.line((p, (x, y)), fill=210 - j * 8, width=2 if j < 6 else 1)
    cleft = blur(field(cracks))
    tint = np.array([179, 174, 160]) if inscribed else np.array([210, 205, 193])
    c = tint + (19 * grain + 11 * flakes + 11 * sand - 43 * pits - 87 * cleft + 7 * damp)[:, :, None]
    h = 1.9 * grain + 0.14 * flakes + 0.08 * sand - 0.88 * pits - 2.8 * cleft
    if inscribed:
        cut, relief = mask(), mask()
        for i, (name, year) in enumerate(
            [("E. VALE", "1781"), ("M. WARD", "1816"), ("A. HOLT", "1694"), ("S. GREY", "1742")]
        ):
            x, y = (i % 2) * 512 + 256, (i // 2) * 512
            d = ImageDraw.Draw(cut)
            for r, w in [(222, 7), (207, 3)]:
                d.arc((x - r, y + 145 - r * 0.54, x + r, y + 145 + r * 0.54), 180, 360, 255, w)
                for s in (-1, 1):
                    u = x + s * (r - w / 2)
                    d.line((u, y + 145, u, y + 450), 255, w)
                d.line((x - r, y + 450, x + r, y + 450), 255, w)
            for j in range(24):
                a = pi * j / 12
                d.line(
                    (
                        x + 107 * cos(a),
                        y + 160 + 66 * sin(a),
                        x + 122 * cos(a),
                        y + 160 + 75 * sin(a),
                    ),
                    255,
                    4,
                )
            d.ellipse((x - 105, y + 95, x + 105, y + 225), outline=255, width=5)
            text(d, x, y + 289, name, 63)
            text(d, x, y + 352, year, 45)
            text(d, x, y + 406, ["IN PACE", "LUX AETERNA", "REQUIES", "IN MEMORIA"][i], 25)
            for s in (-1, 1):
                d.line((x + s * 83, y + 350, x + s * 149, y + 350), 255, 3)
            d = ImageDraw.Draw(relief)
            d.rectangle((x - 13, y + 74, x + 13, y + 247), 255)
            d.rectangle((x - 70, y + 134, x + 70, y + 150), 255)
            for v in [74, 242]:
                d.rectangle((x - 25, y + v - 4, x + 25, y + v + 5), 255)
            for s in (-1, 1):
                d.rectangle((x + s * 70 - 6, y + 128, x + s * 70 + 6, y + 156), 255)
        marks = blur(field(cut), 2)
        emblem = blur(field(relief), 4)
        edge = clip(blur(emblem, 26) - emblem)
        age = clip((Y % 512 - 336) / 150 + 0.07 * flakes)
        stain = clip(0.72 * stain + 0.69 * age)
        c *= (1 - 0.83 * marks - 0.32 * emblem - 1.65 * edge - 0.22 * age)[:, :, None]
        h += -4.6 * marks + 7 * emblem - 5 * edge
    c = mix(c, [73, 81, 50] + (10 * flakes + 9 * sand)[:, :, None], stain * 0.77)
    save(
        "memorial" if inscribed else "limestone",
        c,
        h,
        0.69 + 0.09 * flakes + 0.18 * pits + 0.19 * stain + 0.06 * broad,
    )


def hardware():
    grid(512, 512)
    grain = noise(W)
    age = noise(6) + 0.48 * noise(19) + 0.29 * noise(72)
    corrosion = clip((age - 1.05) * 1.4 + 0.48 * grain)
    pits = clip(0.8 * noise(139) + 0.6 * grain - 1.24)
    scratches = mask()
    d = ImageDraw.Draw(scratches)
    for _ in range(380):
        x, y = rng.uniform(0, W, 2)
        d.line((x, y, x + rng.normal(0, 17), y + rng.normal(0, 5)), int(rng.integers(95, 255)))
    scuff = field(scratches)
    hot = 10 * noise(9, 339) + 8 * grain - 64 * pits + 44 * scuff
    c = np.array([229, 225, 218]) + (hot - 15 * age)[:, :, None]
    c = mix(c, [122, 133, 111] + hot[:, :, None], corrosion)
    save(
        "patina",
        c,
        0.23 * age + 0.12 * grain - 0.94 * pits - 0.89 * scuff + 0.34 * corrosion,
        0.5 + 0.28 * corrosion + 0.08 * grain - 0.13 * scuff + 0.053 * age,
        0.8 - 0.64 * corrosion - 0.27 * pits,
    )
    wax = noise(12, 3) + 0.6 * noise(36, 4) + 0.18 * noise(110, 16)
    save(
        "wax",
        np.array([244, 239, 227]) + (10 * wax + 3 * grain)[:, :, None],
        0.74 * wax + 0.06 * grain,
        0.59 + 0.08 * wax + 0.024 * grain,
    )


def bindings():
    # Eight spines above two covers. Leave a margin for filtered reads.
    grid(1024, 1024)
    dye = np.zeros((H, W, 3), "f")
    tooling = mask()
    d = ImageDraw.Draw(tooling)
    titles = ["UMBRA", "VIGIL", "VESPER", "LUCIS", "NOCTIS", "RITUS", "TENEBRA", "AURORA"]
    colors = [
        [109, 39, 31],
        [55, 74, 64],
        [85, 50, 29],
        [123, 60, 28],
        [48, 54, 74],
        [80, 36, 36],
        [51, 42, 36],
        [99, 44, 28],
    ]
    for i, title in enumerate(titles):
        x = i * 128 + 64
        dye[:512, x - 64 : x + 64] = colors[i]
        for y in (42, 115, 218, 389, 464):
            for f in (-7, 7):
                d.line((x - 58, y + f, x + 58, y + f), 255, 3)
        text(d, x, 166, title, 19)
        text(d, x, 427, ["I", "II", "III", "IV"][i % 4], 27)
        for y, r in [(80, 18), (303, 37)]:
            d.polygon(
                [(x - r, y), (x, y - 1.4 * r), (x + r, y), (x, y + 1.4 * r)], outline=255, width=4
            )
            d.line((x, y - r * 0.8, x, y + r * 0.8), 255, 4)
            d.line((x - r * 0.43, y - r * 0.25, x + r * 0.43, y - r * 0.25), 255, 4)
            for f in (-1, 1):
                d.ellipse((x + f * r - 6, y - 6, x + f * r + 6, y + 6), fill=255)
    for x in (256, 768):
        dye[512:, x - 256 : x + 256] = colors[0 if x == 256 else 1]
        for k in [30, 39, 62]:
            d.rectangle((x - 256 + k, 512 + k, x + 256 - k, 1024 - k), outline=255, width=4)
        for j in range(16):
            a = pi * j / 8
            d.line(
                (x + 117 * sin(a), 768 + 85 * cos(a), x + 154 * sin(a), 768 + 112 * cos(a)), 255, 5
            )
        d.ellipse((x - 108, 690, x + 108, 846), outline=255, width=6)
        d.line((x - 57, 746, x + 57, 746), 255, 15)
        d.line((x, 713, x, 823), 255, 18)
        for u in (-1, 1):
            for v in (-1, 1):
                a, b = x + u * 192, 768 + v * 192
                d.polygon([(a, b), (a - u * 72, b), (a, b - v * 72)], fill=255)
                d.ellipse((a - u * 22 - 7, b - v * 22 - 7, a - u * 22 + 7, b - v * 22 + 7), fill=0)
    skin = noise(228) + noise(401) * 0.52
    hide = noise(26) + 0.67 * noise(87) + 0.39 * skin
    fleck = noise(W)
    foil = field(tooling) * clip(1.14 + 0.22 * hide + 0.14 * fleck)
    spine = Y < 512
    edge = np.where(
        spine,
        np.minimum(64 - abs(X % 128 - 64), 256 - abs(Y - 256)),
        np.minimum(256 - abs(X % 512 - 256), 256 - abs(Y - 768)),
    )
    rub = clip(1 - edge / 26 + 0.17 * hide)
    c = dye * (1 + 0.17 * hide + 0.07 * fleck)[:, :, None]
    c = mix(c, [184, 114, 54], rub * 0.84)
    c = mix(c, [247, 192, 90], foil)
    h = 0.41 * skin + 0.14 * hide + 0.11 * fleck - 1.23 * blur(foil)
    save("binding", c, h, 0.59 + 0.086 * skin - 0.27 * foil, 0.58 * foil)


def folio():
    grid(1024, 640)
    gold, ink, red = mask(), mask(), mask()
    g, d, r = map(ImageDraw.Draw, (gold, ink, red))
    for n, (title, subtitle) in enumerate(
        [("VIGILIA", "The Last Vigil"), ("TENEBRAE", "Of the Dark")]
    ):
        x = 256 + n * 512
        for border, a in [(27, r), (32, g), (47, d)]:
            a.rectangle(
                (x - 256 + border, border, x + 256 - border, H - border), outline=255, width=2
            )
        for sign in (-1, 1):
            for j in range(22):
                u, v = x + sign * (217 + 7 * sin(j * 1.45)), 63 + 24 * j
                g.ellipse((u - 4, v - 5, u + 4, v + 5), fill=255)
        text(r, x, 92, title, 49)
        text(d, x, 132, subtitle, 21)
        for f in (-1, 1):
            g.line((x + f * 97, 134, x + f * 177, 134), 255, 4)
        for i in range(16):
            a = i * pi / 8
            g.line((x + 80 * cos(a), 247 + 80 * sin(a), x + 95 * cos(a), 247 + 95 * sin(a)), 255, 3)
        for radius in [75, 71, 62]:
            d.ellipse((x - radius, 247 - radius, x + radius, 247 + radius), outline=255, width=2)
        if n:
            r.ellipse((x - 46, 201, x + 46, 293), fill=255)
            r.ellipse((x - 21, 195, x + 55, 273), fill=0)
            for a, b in [(14, -24), (30, 0), (3, 6)]:
                g.line((x + a - 7, 247 + b, x + a + 7, 247 + b), 255, 3)
                g.line((x + a, 237 + b, x + a, 257 + b), 255, 3)
        else:
            r.line((x, 198, x, 296), 255, 17)
            r.line((x - 36, 232, x + 36, 232), 255, 16)
        verses = [
            [
                "Keep the last light burning,",
                "even when the bells fall still.",
                "At dusk the watch begins.",
                "At dawn we count our own.",
            ],
            [
                "Walk softly past the yews.",
                "Where the stones bear no name,",
                "the earth remembers those",
                "who did not wait for dawn.",
            ],
        ][n]
        for j, s in enumerate(verses):
            text(d, x, 379 + 36 * j, s, 21)
        g.line((x - 110, 526, x + 110, 526), 255, 3)
        text(r, x, 556, ["XIV", "XV"][n], 21)
    paper = noise(8) + 0.62 * noise(30) + 0.42 * noise(123) + 0.32 * noise(323, 28)
    dust = noise(1024, 640)
    border = np.minimum(256 - abs(X % 512 - 256), 320 - abs(Y - 320))
    age = clip(1 - border / 75 + 0.12 * paper)
    c = np.array([214, 193, 149]) + (9 * paper + 6 * dust)[:, :, None]
    c = mix(c, [112, 70, 29], 0.61 * age)
    c = mix(c, [39, 22, 16], field(ink))
    c = mix(c, [124, 19, 17], field(red))
    c = mix(c, [187, 127, 41], field(gold))
    h = 0.33 * paper + 0.09 * dust + blur(0.97 * field(gold) - 0.53 * field(ink))
    save("folio", c, h, 0.81 - 0.44 * field(gold) + 0.04 * paper, 0.64 * field(gold))
    grid(256, 256)
    lines = noise(4, 177) + 0.53 * noise(1, 256) + 0.3 * noise(27)
    save(
        "leaves",
        np.array([216, 193, 150]) + (28 * lines)[:, :, None],
        lines * 0.73,
        0.76 - 0.12 * lines,
    )


if __name__ == "__main__":
    stone(False)
    stone(True)
    hardware()
    bindings()
    folio()
