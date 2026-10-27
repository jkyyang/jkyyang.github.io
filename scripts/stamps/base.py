"""Shared parts of the city stamps: outlines, lettering, scenery and the function that saves a stamp.

A stamp is 200 x 200 units. From back to front: a white rim (reads on the blue sea), a coloured band (reads on white
paper) that carries the city's name, a window with the scene, and a hero layer that may rise out of the window's top.
Standard library only, and the same input always gives the same file.
"""
import json
import math
import re
from pathlib import Path

ART = Path(__file__).resolve().parents[2] / "public/art/stamps"
LETTERS = json.loads((Path(__file__).parent / "letters.json").read_text())
INK, SKY, LAND, WHITE = "#0e1a30", "#0f5bd0", "#2b7a52", "#ffffff"
RIM = 3.5      # white edge around the band
HERO = 2.2     # ink contour of the landmark
DETAIL = 1.3   # ink lines inside the landmark


# ---------------------------------------------------------------- SVG helpers

def num(v):
    s = f"{v:.1f}"
    s = s.rstrip("0").rstrip(".")
    return "0" if s == "-0" else s


def attrs(extra):
    return "".join(f' {k.replace("_", "-")}="{num(v) if isinstance(v, (int, float)) else v}"' for k, v in extra.items())


def path(d, fill, ink=0, **extra):
    """A filled shape. ink=HERO gives it the ink contour."""
    if ink:
        extra = {"stroke": INK, "stroke_width": ink, "stroke_linejoin": "round", **extra}
    return f'<path fill="{fill}" d="{d}"{attrs(extra)}/>'


def line(d, color=INK, width=DETAIL, cap="round", **extra):
    return (f'<path fill="none" stroke="{color}" stroke-width="{num(width)}" stroke-linecap="{cap}" '
            f'stroke-linejoin="round" d="{d}"{attrs(extra)}/>')


def points(pts, close=True):
    """Path data through (x, y) points."""
    return "M" + "L".join(f"{num(x)} {num(y)}" for x, y in pts) + ("Z" if close else "")


def poly(pts, fill, ink=0, **extra):
    return path(points(pts), fill, ink, **extra)


def rect(x, y, w, h, fill, ink=0, **extra):
    return path(f"M{num(x)} {num(y)}h{num(w)}v{num(h)}h{num(-w)}z", fill, ink, **extra)


def ellipse_d(cx, cy, rx, ry=None):
    rx, ry = round(rx, 1), round(rx if ry is None else ry, 1)     # else the two half arcs do not close cleanly
    return f"M{num(cx - rx)} {num(cy)}a{num(rx)} {num(ry)} 0 1 1 {num(2 * rx)} 0a{num(rx)} {num(ry)} 0 1 1 {num(-2 * rx)} 0z"


def circle(cx, cy, r, fill, ink=0, **extra):
    return path(ellipse_d(cx, cy, r), fill, ink, **extra)


def ellipse(cx, cy, rx, ry, fill, ink=0, **extra):
    return path(ellipse_d(cx, cy, rx, ry), fill, ink, **extra)


def move(art, x=0, y=0, scale=1, turn=0, flip=False):
    """Place a drawing: scale and turn (degrees) about 0,0, then move there."""
    sx = -scale if flip else scale
    size = "" if scale == 1 and not flip else f" scale({sx:.3g} {scale:.3g})"
    return f'<g transform="translate({num(x)} {num(y)}){f" rotate({num(turn)})" if turn else ""}{size}">{art}</g>'


# ---------------------------------------------------------------- lettering

def _advances(text, scale, track):
    """Pen position of each letter and the total width."""
    pen, spots = 0.0, []
    for i, ch in enumerate(text):
        spots.append(pen)
        kern = LETTERS["kerning"].get(text[i:i + 2], 0)
        pen += (LETTERS["glyphs"][ch]["advance"] + kern) * scale + track
    return spots, pen - track


def _glyph(ch, place):
    """Path data of one letter, in relative steps to stay small. Corner roundings under half a unit become corners."""
    out, at = "", (0.0, 0.0)
    for op, *xy in LETTERS["glyphs"][ch]["outline"]:
        if op == "Z":
            out, at = out + "z", start
            continue
        spots = [place(xy[i], xy[i + 1]) for i in range(0, len(xy), 2)]
        end = tuple(round(v, 1) for v in spots[-1])
        if op == "M":
            out += f"M{num(end[0])} {num(end[1])}"
            at = start = end
            continue
        if math.dist(end, at) < .5:
            continue
        out += op.lower() + " ".join(f"{num(x - at[0])} {num(y - at[1])}" for x, y in spots[:-1] + [end])
        at = end
    return out


def _fit(text, cap, track, room):
    """Shrink the cap height until the name fits the room."""
    text = text.upper()
    width = _advances(text, cap / LETTERS["capHeight"], track)[1]
    if room and width > room:
        cap, track = cap * room / width, track * room / width
    scale = cap / LETTERS["capHeight"]
    return text, cap, scale, *_advances(text, scale, track)


def letters(text, x, y, cap=17, fill=WHITE, track=1.2, room=None, **extra):
    """The text centred on x, baseline at y. cap = cap height. room = greatest width."""
    text, cap, scale, spots, width = _fit(text, cap, track, room)
    left = x - width / 2
    d = "".join(_glyph(ch, lambda u, v, s=s: (left + s + u * scale, y - v * scale)) for ch, s in zip(text, spots))
    return path(d, fill, **extra)


def letters_arc(text, cx, cy, rx, ry=None, cap=17, fill=WHITE, track=1.2, room=None, top=False, **extra):
    """The text centred along an ellipse that holds its baseline: at the bottom, or over the top with top=True."""
    ry = rx if ry is None else ry
    text, cap, scale, spots, width = _fit(text, cap, track, room)
    # letters widen or tighten away from the baseline, so space them on the ellipse through their middle
    mid = cap / 2 if top else -cap / 2
    table, total, last = [(0.0, 0.0)], 0.0, None
    for i in range(0, 1801):
        a = i / 1800 * math.pi
        p = ((rx + mid) * math.sin(a), (ry + mid) * math.cos(a))
        if last:
            total += math.dist(p, last)
            table.append((total, a))
        last = p

    def angle(s):
        want = abs(s)
        lo = next((i for i, (t, _) in enumerate(table) if t >= want), len(table) - 1)
        return math.copysign(table[lo][1], s)

    d = ""
    for ch, s in zip(text, spots):
        half = LETTERS["glyphs"][ch]["advance"] * scale / 2
        a = angle(s + half - width / 2)
        up = 1 if top else -1
        bx, by = cx + rx * math.sin(a), cy - up * ry * math.cos(a)
        nx, ny = math.sin(a) / rx, -up * math.cos(a) / ry       # outward normal
        n = math.hypot(nx, ny)
        nx, ny = nx / n * up, ny / n * up                       # the letter's up
        d += _glyph(ch, lambda u, v: (bx + (u * scale - half) * -ny + v * scale * nx,
                                      by + (u * scale - half) * nx + v * scale * ny))
    return path(d, fill, **extra)


# ---------------------------------------------------------------- outlines

def _rounded(pts, r):
    """A closed polygon with corners rounded by quadratic curves."""
    d = ""
    for i, p in enumerate(pts):
        a, b = pts[i - 1], pts[(i + 1) % len(pts)]
        ends = []
        for q in (a, b):
            k = min(r / math.dist(p, q), 0.5)
            ends.append((p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k))
        d += f"{'L' if d else 'M'}{num(ends[0][0])} {num(ends[0][1])}Q{num(p[0])} {num(p[1])} {num(ends[1][0])} {num(ends[1][1])}"
    return d + "Z"


def _scallops(r, n):
    pts = [(100 + r * math.sin(i / n * math.tau), 100 - r * math.cos(i / n * math.tau)) for i in range(n + 1)]
    bump = math.pi * r / n * 1.12
    return f"M{num(pts[0][0])} {num(pts[0][1])}" + "".join(f"A{num(bump)} {num(bump)} 0 0 1 {num(x)} {num(y)}" for x, y in pts[1:]) + "Z"


def _perforated(x, y, w, h, bite=4.4, pitch=13, corner=4):
    """A rectangle with round bites out of every edge."""
    d, at = f"M{num(x)} {num(y)}", (x, y)
    for dx, dy, run in ((1, 0, w), (0, 1, h), (-1, 0, w), (0, -1, h)):
        n = round((run - 2 * corner) / pitch)
        flat = (run - 2 * corner - 2 * bite * n) / (n - 1)
        for i in range(n):
            for step, arc in ((flat if i else corner, 0), (2 * bite, 1)):
                at = (at[0] + dx * step, at[1] + dy * step)
                d += f"A{num(bite)} {num(bite)} 0 0 0 {num(at[0])} {num(at[1])}" if arc else f"L{num(at[0])} {num(at[1])}"
        at = (at[0] + dx * corner, at[1] + dy * corner)
        d += f"L{num(at[0])} {num(at[1])}"
    return d + "Z"


def _arch(l, t, w, b, r=5):
    h = w / 2
    return (f"M{num(l)} {num(t + h)}a{num(h)} {num(h)} 0 0 1 {num(w)} 0V{num(b - r)}q0 {r} {-r} {r}H{num(l + r)}"
            f"q{-r} 0 {-r} {-r}z")


def _shield(l, t, w, tip, r=6):
    x, m = l + w, l + w / 2
    side = t + (tip - t) * 0.5
    low = t + (tip - t) * 0.84
    return (f"M{num(l + r)} {num(t)}H{num(x - r)}q{r} 0 {r} {r}V{num(side)}C{num(x)} {num(low)} {num(m + w * .2)} {num(tip - 8)} "
            f"{num(m)} {num(tip)}C{num(m - w * .2)} {num(tip - 8)} {num(l)} {num(low)} {num(l)} {num(side)}V{num(t + r)}q0 {-r} {r} {-r}z")


def _hexagon(inset, bottom=None):
    """A wide hexagon, flat at the top and the bottom. bottom cuts it off there."""
    i, k = inset, inset * 0.6
    t, b = 14 + i, 186 - i
    x = lambda y: 4 + i * 1.12 + abs(100 - y) * 38 / 86
    pts = [(x(t), t), (200 - x(t), t), (200 - x(100), 100)]
    if bottom and bottom < b:
        b = bottom
    return pts + [(200 - x(b), b), (x(b), b), (x(100), 100)]


# kind: (band, window, lettering). The window's box is noted for whoever composes a scene.
FRAMES = {
    # window: circle, centre 100,90, radius 74 -> x 26-174, y 16-164
    "round": (ellipse_d(100, 100, 96), ellipse_d(100, 90, 74), ("arc", 100, 100, 89, 89, 172)),
    # window: circle, centre 100,88, radius 71 -> x 29-171, y 17-159
    "scallop": (_scallops(89, 26), ellipse_d(100, 88, 71), ("arc", 100, 100, 83.5, 83.5, 150)),
    # lying oval; window: centre 100,89, 80 x 56 -> x 20-180, y 33-145
    "oval": (ellipse_d(100, 100, 96, 78), ellipse_d(100, 89, 80, 56), ("arc", 100, 100, 89, 71, 142)),
    # standing oval; window: centre 100,88, 64 x 73 -> x 36-164, y 15-161
    "oval-tall": (ellipse_d(100, 100, 80, 96), ellipse_d(100, 88, 64, 73), ("arc", 100, 100, 73, 89, 122)),
    # window: x 27-173, y 12-163, top half-circle of radius 73 round 100,85
    "arch": (_arch(19, 4, 162, 196, 9), _arch(27, 12, 146, 163, 3), ("line", 100, 187, 144)),
    # window: x 12-188 at y 100, 50-150 at the top (y 22); bottom at y 154
    "hexagon": (_rounded(_hexagon(0), 9), _rounded(_hexagon(8, 154), 5), ("line", 100, 177, 122)),
    # lying postage stamp; window: x 15-185, y 29-145
    "postage": (_perforated(4, 18, 192, 164), rect(15, 29, 170, 116, "#")[len('<path fill="#" d="'):-3], ("line", 100, 169, 162)),
    # standing postage stamp; window: x 29-171, y 15-157
    "postage-tall": (_perforated(18, 4, 164, 192), rect(29, 15, 142, 142, "#")[len('<path fill="#" d="'):-3], ("line", 100, 181, 138)),
    # the name is at the top; window: x 23-177, y 39-187, narrowing below y 115
    "shield": (_shield(14, 5, 172, 196, 9), _shield(23, 39, 154, 186, 3), ("line", 100, 31, 150)),
}


# Left and right side of the opening through which a hero may rise over the band. None under the shield's name.
OPEN = {"round": (26, 174), "scallop": (29, 171), "oval": (20, 180), "oval-tall": (36, 164), "arch": (27, 173),
        "hexagon": (42, 158), "postage": (15, 185), "postage-tall": (29, 171), "shield": (0, 0)}


# ---------------------------------------------------------------- scenery

def water(y, color, crest=WHITE, rows=(9, 21), left=0, right=200, width=1.8, bottom=200):
    """Flat water from y down, with short broken wave lines at the given depths."""
    out = rect(left, y, right - left, bottom - y, color)
    d = ""
    for i, depth in enumerate(rows):
        x = left + 7 + 17 * (i % 2)
        while x < right:
            d += f"M{num(x)} {num(y + depth)}q4 -3.4 8 0t8 0"
            x += 34
    return out + line(d, crest, width)


def cloud(x, y, scale=1.0, fill=WHITE):
    """A flat-bottomed cloud about 34 wide, x,y at the middle of its base."""
    p = lambda v: num(v * scale)
    return path(f"M{num(x - 17 * scale)} {num(y)}a{p(5)} {p(5)} 0 0 1 {p(3)} {p(-9.4)}a{p(8)} {p(8)} 0 0 1 {p(14)} {p(-4)}"
                f"a{p(6.5)} {p(6.5)} 0 0 1 {p(11)} {p(4.4)}a{p(4.6)} {p(4.6)} 0 0 1 {p(4)} {p(9)}z", fill)


def sun(x, y, r, fill=WHITE):
    return circle(x, y, r, fill)


def conifers(spots, fill, base=None):
    """Firs in one path. spots = (x, base, height), or (x, height) with base."""
    d = ""
    for s in spots:
        x, b, h = s if len(s) == 3 else (s[0], base, s[1])
        w = h * 0.23
        d += points([(x, b - h), (x + w * .62, b - h * .62), (x + w * .34, b - h * .62), (x + w, b - h * .3), (x + w * .55, b - h * .3),
                     (x + w * 1.3, b), (x - w * 1.3, b), (x - w * .55, b - h * .3), (x - w, b - h * .3), (x - w * .34, b - h * .62),
                     (x - w * .62, b - h * .62)])
    return path(d, fill)


def trees(spots, base, fill, light=None, ink=0):
    """Round leafy trees standing in a hedge that runs down from base. spots = (x, radius); light adds a lit top left, ink a contour."""
    left, right = min(x - r for x, r in spots), max(x + r for x, r in spots)
    crowns = "".join(ellipse_d(x, base - r * .6, r) for x, r in spots)
    out = (line(crowns, INK, ink * 2) if ink else "") + path(crowns, fill) + rect(left, base - 4, right - left, 64, fill)
    if light:
        out += path("".join(ellipse_d(x - r * .16, base - r * .78, r * .62) for x, r in spots), light)
    return out


def mountain(x, top, base, left, right, fill, shade=None, snow=None, line_at=0.36):
    """One peak at x,top standing on base from left to right: shaded right face, zigzag snow down to line_at of its height."""
    out = poly([(left, base), (x, top), (right, base)], fill)
    if shade:
        k = (right - x) * .16
        out += poly([(x, top), (right, base), (x + k, base), (x - k * .5, top + (base - top) * .6), (x + k * .9, top + (base - top) * .34)], shade)
    if snow:
        h = (base - top) * line_at
        lx, rx = x + (left - x) * line_at, x + (right - x) * line_at
        w = rx - lx
        out += poly([(x, top), (rx, top + h), (rx - w * .17, top + h * .8), (rx - w * .32, top + h * 1.2), (lx + w * .45, top + h * .78),
                     (lx + w * .28, top + h * 1.12), (lx + w * .14, top + h * .84), (lx, top + h)], snow)
    return out


def skyline(blocks, base, fill):
    """Flat towers in one path. blocks = (x, width, height)."""
    return path("".join(f"M{num(x)} {num(base)}v{num(-h)}h{num(w)}v{num(h)}z" for x, w, h in blocks), fill)


def windows(x, y, cols, rows, dx, dy, w, h, fill):
    """A grid of small windows in one path."""
    return path("".join(f"M{num(x + c * dx)} {num(y + r * dy)}h{num(w)}v{num(h)}h{num(-w)}z" for r in range(rows) for c in range(cols)), fill)


# ---------------------------------------------------------------- the stamp

def stamp(slug, kind, band, sky, scene, hero="", ink=WHITE, frame=WHITE, name=None, cap=17):
    """Compose a stamp and save it.

    band: colour of the border that carries the name. sky: the window's background. scene: art clipped to the window.
    hero: art in front of it, clipped at the window's sides and foot but free to rise over the band at the top.
    ink: colour of the letters. frame: the thin line round the window.
    """
    outline, window, (how, x, y, *rest) = FRAMES[kind]
    name = name or slug.replace("-", " ")
    if how == "arc":
        rx, ry, room = rest
        title = letters_arc(name, x, y, rx, ry, cap=cap, fill=ink, room=room)
    else:
        title = letters(name, x, y, cap=cap, fill=ink, room=rest[0])
    left, right = OPEN[kind]
    top = f"M{left} 0H{right}V92H{left}z"
    write(slug, "".join((
        f'<clipPath id="{slug}-w"><path d="{window}"/></clipPath>',
        f'<clipPath id="{slug}-h"><path d="{window}"/><path d="{top}"/></clipPath>' if hero else "",
        path(outline, band, stroke=WHITE, stroke_width=RIM * 2, stroke_linejoin="round", paint_order="stroke"),
        path(window, sky),
        f'<g clip-path="url(#{slug}-w)">{scene}</g>',
        path(window, "none", stroke=frame, stroke_width=1.8) if frame else "",
        f'<g clip-path="url(#{slug}-h)">{hero}</g>' if hero else "",
        title,
    )))


def write(slug, body):
    ART.mkdir(parents=True, exist_ok=True)
    body = re.sub(r' d="[^"]*"', lambda m: re.sub(r"(?<=[\d.]) (?=-)", "", m[0]), body)
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">{body}</svg>\n'
    size = len(svg.encode())
    if size >= 14 * 1024:
        raise SystemExit(f"{slug}.svg is {size} bytes, over 14 KB")
    (ART / f"{slug}.svg").write_text(svg)
    print(f"{slug}.svg {size / 1024:.1f} KB")
