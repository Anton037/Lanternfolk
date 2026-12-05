"""Generate Lanternfolk's painterly surface atlas (public/textures/surface-atlas.webp) and the app icons.

    python3 tools/build-art.py        (needs Pillow and numpy)

The surface atlas gives every cel-shaded material its brushwork: R = painterly value / brush height,
G = micro-roughness, B = edge glint. Tiles blend CC0 Poly Haven material maps from tools/texture-sources/
with directional gouache strokes. SURFACE_SPEC in src/engine/webgl2.js picks a tile per finish.
"""
from pathlib import Path
import math

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

PUBLIC = Path(__file__).resolve().parents[1] / "public"
TAU = math.tau


def periodic_fbm(size, octaves, seed, anisotropy=(1.0, 1.0)):
    """Seamless periodic multi-octave painterly value/brush noise."""
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:size, 0:size] / size
    acc = np.zeros((size, size), dtype=np.float32)
    amp = 0.55
    total = 0.0
    for oct_i in range(octaves):
        freq = 2 ** (oct_i + 1)
        fx = max(1, int(round(freq * anisotropy[0])))
        fy = max(1, int(round(freq * anisotropy[1])))
        # Sum several oriented harmonic waves + phase jitter for directional brushstroke feel
        layer = np.zeros((size, size), dtype=np.float32)
        for _ in range(3):
            kx = int(rng.integers(-fx, fx + 1)) or 1
            ky = int(rng.integers(-fy, fy + 1)) or 1
            phase = rng.uniform(0, TAU)
            layer += np.cos(TAU * (kx * x + ky * y) + phase)
        acc += (layer / 3.0) * amp
        total += amp
        amp *= 0.52
    return acc / max(total, 1e-6)


ATLAS_TILE = 512
ATLAS_GUTTER = 32


def add_gutter(pixels):
    pixels = np.clip(pixels, 0, 255).astype("uint8")
    return Image.fromarray(np.pad(pixels, ((ATLAS_GUTTER, ATLAS_GUTTER), (ATLAS_GUTTER, ATLAS_GUTTER), (0, 0)), mode="wrap"))


def brush_strokes(size, count, seed, angle_deg, spread_deg, length_range, width_range, strength):
    """Stamp seamless wrapped tapered painterly brushstroke dabs into a float32 canvas."""
    rng = np.random.default_rng(seed)
    canvas = Image.new("L", (size, size), 128)
    draw = ImageDraw.Draw(canvas)
    for _ in range(count):
        cx = rng.uniform(0, size)
        cy = rng.uniform(0, size)
        ang = math.radians(angle_deg + rng.uniform(-spread_deg, spread_deg))
        length = rng.uniform(*length_range) * size
        width = max(2, int(round(rng.uniform(*width_range) * size)))
        val = int(round(128 + rng.uniform(-1.0, 1.0) * 120 * strength))
        ca, sa = math.cos(ang), math.sin(ang)
        dx, dy = ca * length * 0.5, sa * length * 0.5
        px, py = -sa * width * 0.5, ca * width * 0.5
        for ox in (-size, 0, size):
            for oy in (-size, 0, size):
                x0, y0 = cx - dx + ox, cy - dy + oy
                x1, y1 = cx + dx + ox, cy + dy + oy
                if (max(x0, x1) < -width or min(x0, x1) > size + width or
                        max(y0, y1) < -width or min(y0, y1) > size + width):
                    continue
                # Tapered diamond/elliptical gouache brushstroke dab instead of flat line cap
                mx, my = cx + ox, cy + oy
                pts = [
                    (x0, y0),
                    (mx - dx * 0.32 + px, my - dy * 0.32 + py),
                    (mx + dx * 0.32 + px * 0.92, my + dy * 0.32 + py * 0.92),
                    (x1, y1),
                    (mx + dx * 0.32 - px * 0.92, my + dy * 0.32 - py * 0.92),
                    (mx - dx * 0.32 - px, my - dy * 0.32 - py),
                ]
                draw.polygon(pts, fill=val)
    pad = 6
    wrapped = Image.fromarray(np.pad(np.asarray(canvas), pad, mode="wrap"))
    blurred = wrapped.filter(ImageFilter.GaussianBlur(1.5)).crop((pad, pad, size + pad, size + pad))
    arr = np.asarray(blurred, dtype=np.float32)
    return (arr - 128.0) / 120.0


TEX_SOURCES = Path(__file__).resolve().parent / "texture-sources"


def load_material_map(name, kind, size):
    """Load a seamless CC0 Poly Haven material map as a zero-mean [-1..1] float32 tile."""
    p = TEX_SOURCES / f"{name}_{kind}.webp"
    if not p.exists():
        return np.zeros((size, size), dtype=np.float32)
    im = Image.open(p).convert("L").resize((size, size), Image.Resampling.BICUBIC)
    arr = np.asarray(im, dtype=np.float32) / 255.0
    return (arr - float(arr.mean())) * 2.0


def make_surface_atlas():
    """3x2 seamless brushwork atlas (256x256 per tile, baked with a wrap gutter). Tile layout (col, row):
      (0,0) metal (brass lamps, the dish, hinges)   (1,0) cloth (felt, the tent, cloaks, knitted gloves)
      (2,0) organic (the folk, wax, bark)           (0,1) paper (card faces, the storybook map, puppet screen)
      (1,1) wood and stone (the table, shelves)     (2,1) ice and crystal
    Each channel is rounded to 2/255 steps before lossless WebP encoding, which keeps the independent data
    channels free of chroma bleeding at an error of one 8-bit value.
    """
    size = ATLAS_TILE - 2 * ATLAS_GUTTER
    tile_size = ATLAS_TILE // 2
    atlas = Image.new("RGB", (tile_size * 3, tile_size * 2))
    configs = [
        # (angle, spread, stroke_count, ridge_freq, roughness_base, seed, source texture or None)
        (0, 8, 520, 10, 0.24, 701, "blue_metal_plate"),  # metal: brushed brass and iron grain
        (90, 4, 900, 24, 0.78, 707, None),  # cloth: a fine woven cross-grain
        (74, 38, 440, 7, 0.66, 703, "bark_bluegum"),  # organic: velvety fur, wax and bark
        (20, 60, 260, 3, 0.86, 708, "clay_plaster"),  # paper: soft laid paper tooth
        (8, 18, 460, 7, 0.70, 705, "ash_veneer"),  # wood and stone: timber and masonry gouache
        (-45, 16, 360, 11, 0.14, 706, "marble_01"),  # ice and crystal: faceted veining
    ]
    y, x = np.mgrid[0:size, 0:size] / size
    for idx, (ang, spread, count, rfreq, rough_base, seed, src) in enumerate(configs):
        fbm = periodic_fbm(size, 4, seed)
        strokes = brush_strokes(size, count, seed + 11, ang, spread, (0.06, 0.24), (0.008, 0.024), 0.92)
        if src:
            real_val = load_material_map(src, "diffuse", size)
            real_rough = load_material_map(src, "rough", size)
        else:
            # woven cloth: warp and weft threads crossing over and under each other
            warp = np.sin(TAU * x * 64) * np.sign(np.sin(TAU * y * 32))
            weft = np.sin(TAU * y * 64) * np.sign(np.sin(TAU * x * 32))
            real_val = ((warp + weft) * 0.5).astype(np.float32)
            real_rough = (np.abs(warp - weft) * 0.25).astype(np.float32)
        tooth = np.random.default_rng(seed + 29).normal(0, 0.018, (size, size)).astype(np.float32)
        val = np.clip(0.50 + fbm * 0.12 + strokes * 0.16 + real_val * 0.18 + tooth, 0.0, 1.0)
        rough = np.clip(rough_base + fbm * 0.08 - strokes * 0.07 + real_rough * 0.14, 0.05, 0.98)
        bins_x = round(rfreq * math.cos(math.radians(ang)))
        bins_y = round(rfreq * math.sin(math.radians(ang)))
        band = np.abs(np.cos(TAU * (x * bins_x + y * bins_y + fbm * 0.35)))
        glint = np.clip((band**7) * 0.36 + np.maximum(0.0, strokes) * 0.24 + np.maximum(0.0, real_val) * 0.16, 0.0, 1.0)
        rgb = np.dstack([val * 255.0, rough * 255.0, glint * 255.0])
        # bake the first mip level while keeping the periodic gutter around each tile
        tile = add_gutter(rgb).resize((tile_size, tile_size), Image.Resampling.BOX)
        atlas.paste(tile, (tile_size * (idx % 3), tile_size * (idx // 3)))
    levels = [min(255, ((value + 1) // 2) * 2) for value in range(256)]
    atlas.point(levels * 3).save(PUBLIC / "textures" / "surface-atlas.webp", "WEBP", lossless=True, method=6)


def lantern_icon(side):
    """The Lanternfolk icon: a brass lantern glowing over two fanned cards on a warm night-plum ground."""
    k = 4  # draw large, then scale down for smooth edges
    n = side * k
    img = Image.new("RGB", (n, n), "#2a1b2a")
    # warm radial glow behind the lantern
    yy, xx = np.mgrid[0:n, 0:n] / n
    d = np.sqrt((xx - 0.5) ** 2 + (yy - 0.44) ** 2)
    glow = np.clip(1.0 - d / 0.62, 0, 1) ** 1.6
    base = np.array([42, 27, 42], dtype=np.float32)
    warm = np.array([196, 118, 62], dtype=np.float32)
    rgb = base[None, None, :] * (1 - glow[..., None]) + warm[None, None, :] * glow[..., None] * 0.85
    img = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
    draw = ImageDraw.Draw(img, "RGBA")
    u = n / 100.0

    def card(cx, cy, w, h, ang, fill, edge):
        c, s_ = math.cos(math.radians(ang)), math.sin(math.radians(ang))
        pts = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
        draw.polygon([(cx + (px * c - py * s_) * u, cy + (px * s_ + py * c) * u) for px, py in pts], fill=fill, outline=edge, width=max(1, int(u * 0.8)))

    # two fanned cards at the bottom
    card(50 * u - 9 * u, 74 * u, 26, 36, -14, (238, 222, 192, 255), (120, 78, 46, 255))
    card(50 * u + 9 * u, 74 * u, 26, 36, 12, (246, 232, 204, 255), (120, 78, 46, 255))
    draw.ellipse((50 * u + 4 * u, 68 * u, 50 * u + 14 * u, 78 * u), fill=(214, 120, 90, 255))
    # the lantern: ring, cap, glass with flame, base
    brass = (214, 160, 78, 255)
    dark = (120, 78, 40, 255)
    draw.arc((43 * u, 12 * u, 57 * u, 24 * u), 180, 360, fill=brass, width=int(2.2 * u))
    draw.polygon([(36 * u, 30 * u), (64 * u, 30 * u), (56 * u, 22 * u), (44 * u, 22 * u)], fill=brass, outline=dark)
    draw.rounded_rectangle((38 * u, 30 * u, 62 * u, 56 * u), radius=4 * u, fill=(255, 226, 150, 255), outline=dark, width=int(1.6 * u))
    fl = Image.new("L", (n, n), 0)
    ImageDraw.Draw(fl).ellipse((45 * u, 34 * u, 55 * u, 52 * u), fill=255)
    fl = fl.filter(ImageFilter.GaussianBlur(3 * u))
    img.paste(Image.new("RGB", (n, n), (255, 250, 220)), (0, 0), fl)
    draw = ImageDraw.Draw(img, "RGBA")
    draw.ellipse((47 * u, 38 * u, 53 * u, 50 * u), fill=(255, 170, 70, 255))
    draw.ellipse((48.6 * u, 42 * u, 51.4 * u, 49 * u), fill=(255, 244, 200, 255))
    for x in (44, 50, 56):
        draw.line((x * u, 30 * u, x * u, 56 * u), fill=dark, width=int(1.2 * u))
    draw.rounded_rectangle((35 * u, 55 * u, 65 * u, 60 * u), radius=2 * u, fill=brass, outline=dark)
    return img.resize((side, side), Image.Resampling.LANCZOS)


def make_app_icons():
    for name, side in [("icon-512", 512), ("icon-192", 192), ("apple-touch-icon", 180), ("favicon-48", 48)]:
        lantern_icon(side).save(PUBLIC / f"{name}.png", optimize=True)
    # maskable: the same art inset into the safe zone on the ground colour
    inner = lantern_icon(512 - 2 * 76)
    mask = Image.new("RGB", (512, 512), "#2a1b2a")
    mask.paste(inner, (76, 76))
    mask.save(PUBLIC / "icon-maskable-512.png", optimize=True)


if __name__ == "__main__":
    make_surface_atlas()
    make_app_icons()
