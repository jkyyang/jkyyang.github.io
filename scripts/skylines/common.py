"""What every skyline shares: colours for day and night, shapes, facades, lights, land, water and trees.

Each picture is 1600 x 480 with a transparent background: the ground line at 420, and a solid bank below it. Heights are measured UP from
the ground, so (x, 0) is on the ground, (x, 380) is the top of the tallest tower and (x, -60) is the lower edge of the picture. Every
skyline starts and ends with low land exactly EDGE units high, so the pictures join in any order without a step.
Heights keep the real proportions among the towers of one city, or those seen from its best known view (Shanghai, Hong Kong); small landmarks (bridges, gates, trees, statues) are drawn larger than life,
or the train would hide them.

A colour is a name such as NEAR, which finish() turns into its day or night value. So a city is drawn once and comes out twice. What
belongs to one time only goes through by_day() or by_night(). For the evening, evening.py takes the lights off the night again.
What moves by itself goes through live(), in the place where it rests, so the full picture shows it there and still() leaves it out.
An `outline` is a list of (x, height) points. mirror(), rect() and trace() make one, and poly(), facade() and glow() use it.
The light falls from the left. finish() joins neighbours of one colour into one path: draw the bodies of a group first, then their windows.
"""
import json
import math
import re
import zlib

WIDTH, HEIGHT, EDGE = 1600, 420, 40
BANK = 60  # Solid land under the ground line. It lifts the low buildings above the train.

FAR, MID, NEAR, LIGHT, WATER, WINDOW, WARM, RED = "@far", "@mid", "@near", "@light", "@water", "@window", "@warm", "@red"
DAY = {FAR: "#2a6fdb", MID: "#0c4cb0", NEAR: "#0a3d8f", LIGHT: "#c3d6f3", WATER: "#1a5cc4", WINDOW: "#c3d6f3", WARM: "#ffe2ad", RED: "#ff5a4d"}
NIGHT = {FAR: "#132b60", MID: "#193878", NEAR: "#204792", LIGHT: "#86a8dc", WATER: "#102654", WINDOW: "#d3e3fb", WARM: "#ffe2ad", RED: "#ff5a4d"}
NEXT = {NEAR: MID, MID: FAR, FAR: MID}  # The blue for details on another one


# ---------------------------------------------------------------- day and night

def finish(svg, night):
    """Turn a drawing into its day or its night version, with neighbours of one colour in one path."""
    colours = NIGHT if night else DAY
    keep, drop = ("night", "day") if night else ("day", "night")
    svg = LIVE.sub(lambda found: found[3] if found[1] == "live" else "", svg)
    svg = re.sub(rf"<{drop}>.*?</{drop}>|</?{keep}>", "", svg)
    return join(re.sub(r"@\w+", lambda name: colours[name[0]], svg), colours)


def join(svg, colours):
    """Neighbours of one colour in one path."""
    lit_up = re.compile(f'stroke="({colours[WINDOW]}|{colours[WARM]})"')
    out = []
    for tag in re.findall(r"<[^>]+>", svg):
        path = re.fullmatch(r'<path (.*) d="([^"]*)"/>', tag)
        if not path or "evenodd" in path[1]:
            out.append([tag, ""])
            continue
        look, d = path.groups()
        at = len(out) - 1
        # Windows never overlap, so pale and warm ones may change places.
        while at > 0 and out[at][0] != look and lit_up.search(look) and lit_up.search(out[at][0]):
            at -= 1
        if out and out[at][0] == look:
            out[at][1] += d
        else:
            out.append([look, d])
    return "".join(f'<path {look} d="{d}"/>' if d else look for look, d in out)


def by_day(svg):
    """Drawn by day only."""
    return f"<day>{finish(svg, False)}</day>"


def by_night(svg):
    """Drawn at night only."""
    return f"<night>{finish(svg, True)}</night>"


def chance(*seed):
    """A number from 0 to 1 that is always the same for the same seed."""
    return zlib.crc32(repr(seed).encode()) / 2 ** 32


# ---------------------------------------------------------------- what moves by itself

LIVE = re.compile(r"<(live|spare) (.*?)>(.*?)</\1>")


def live(svg, box, path=None, seconds=0, window=None, ease="ease-in-out", behind=False, shown=True):
    """A part of a drawing that moves by itself and gets a picture of its own. `box` is where it rests, and `window` the box outside of which
    it is not seen: (left, top height, width, height) each. In `seconds` it goes along `path`: [(share of the time, units right, units up)],
    from its resting place and back to it, or turns once against the clock if there is no path. Without `seconds` it stands, in front of
    the parts before it. `behind` puts it behind the whole city. `shown` is False if it can't be seen at its resting place, or repeats
    what is in the drawing: then it is in no other picture."""
    place = lambda b: b and [round(v, 1) for v in (b[0], HEIGHT - b[1], b[2], b[3])]
    facts = {"box": place(box), "window": place(window), "behind": behind, "seconds": seconds, "ease": path and ease,
             "path": path and [[when, round(right, 1), round(-up, 1)] for when, right, up in path]}
    tag = "live" if shown else "spare"
    return f"<{tag} {json.dumps({key: value for key, value in facts.items() if value})}>{svg}</{tag}>"


def passing(box, window):
    """The path of a train that stands a while, leaves through the right side of its window and comes in again at the left. It goes on
    a little out of sight, so that it neither starts nor stops there."""
    out, back = window[0] + window[2] - box[0], window[0] - box[0] - box[2]
    return [(0, 0, 0), (.12, 0, 0), (.42, out * 1.5, 0), (.42, back * 1.5, 0), (.5, back * 1.5, 0), (.8, 0, 0), (1, 0, 0)]


def still(svg):
    """A drawing without what moves by itself."""
    return LIVE.sub("", svg)


def living(svg):
    """What moves by itself in a drawing: [(facts, drawing)], from back to front."""
    return [(json.loads(found[2]), found[3]) for found in LIVE.finditer(svg)]


def cut(svg, box):
    """Only the pieces of a drawing that reach into a box, (left, top height, width, height). For lines, corners and rows of windows."""
    left, right, top, foot = box[0], box[0] + box[2], HEIGHT - box[1], HEIGHT - box[1] + box[3]

    def near(piece):
        if "a" in piece:  # a circle, which begins at its left end
            x, y, r = (float(n) for n in re.findall(r"-?[\d.]+", piece)[:3])
            spots = [(x, y - r), (x + 2 * r, y + r)]
        else:
            n = [float(n) for n in re.findall(r"-?[\d.]+", piece.replace("h0", ""))]
            spots = list(zip(n[::2], n[1::2]))
        xs, ys = zip(*spots)
        return min(xs) - 3 < right and max(xs) + 3 > left and min(ys) - 3 < foot and max(ys) + 3 > top

    def path(found):
        d = "".join(piece for piece in re.findall(r"M[^M]*", found[2]) if near(piece))
        return f'{found[1]} d="{d}"/>' if d else ""

    return re.sub(r'(<path[^>]*?) d="([^"]*)"/>', path, svg)


# ---------------------------------------------------------------- shapes

def num(v):
    return f"{v:.1f}".rstrip("0").rstrip(".").replace("-0.", "-.") if v % 1 else str(int(v))


def flip(d):
    """Turn a path with heights (absolute M L C Q Z only) into SVG coordinates."""
    out, is_x = [], True
    for token in re.findall(r"[MLCQZ]|-?[\d.]+", d):
        if token in "MLCQZ":
            out.append(token)
            is_x = True
        else:
            out.append(num(float(token) if is_x else HEIGHT - float(token)))
            is_x = not is_x
    return re.sub(r" ?([MLCQZ]) ?", r"\1", " ".join(out))


def shape(color, d):
    """A filled path. Subpaths inside another one are holes."""
    return f'<path fill="{color}" fill-rule="evenodd" d="{flip(d)}"/>'


def stroke(color, width, d):
    return f'<path fill="none" stroke="{color}" stroke-width="{num(width)}" d="{flip(d)}"/>'


def points(pairs, close=True):
    return "M" + "L".join(f"{x:.1f} {h:.1f} " for x, h in pairs) + ("Z" if close else "")


def poly(color, *pairs):
    """A filled outline without holes, always drawn clockwise so that neighbours can share a path."""
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pairs, pairs[1:] + pairs[:1]))
    return f'<path fill="{color}" d="{flip(points(pairs if area < 0 else pairs[::-1]))}"/>'


def mirror(cx, *right):
    """A symmetric outline from the ground up: `right` lists (half width, height)."""
    return [(cx + w, h) for w, h in right] + [(cx - w, h) for w, h in reversed(right)]


def tower(color, cx, *right):
    return poly(color, *mirror(cx, *right))


def rect(x, w, h, base=0):
    """The outline of a box."""
    return [(x, base), (x, h), (x + w, h), (x + w, base)]


def trace(d, steps=8):
    """The outline of a path of M L C Q Z in heights, with its curves as short straight lines."""
    pairs = []
    for command, rest in re.findall(r"([MLCQ])([^MLCQZ]*)", d):
        v = [float(n) for n in re.findall(r"-?[\d.]+", rest)]
        ends = list(zip(v[::2], v[1::2]))
        size = {"M": 1, "L": 1, "Q": 2, "C": 3}[command]
        for i in range(0, len(ends), size):
            curve = ([pairs[-1]] if size > 1 else []) + ends[i:i + size]
            for step in range(1, steps + 1) if size > 1 else (1,):
                line, t = curve, step / steps
                while len(line) > 1:
                    line = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for a, b in zip(line, line[1:])]
                pairs.append(line[0])
    return pairs


def box(color, x, w, h, base=0):
    return f'<path fill="{color}" d="M{num(x)} {num(HEIGHT - h)}h{num(w)}v{num(h - base)}h{num(-w)}z"/>'


def boxes(color, *specs):
    return "".join(box(color, *spec) for spec in specs)


def circle(color, x, h, r):
    return f'<path fill="{color}" d="M{num(x - r)} {num(HEIGHT - h)}a{num(r)} {num(r)} 0 1 1 {num(2 * r)} 0a{num(r)} {num(r)} 0 1 1 {num(-2 * r)} 0z"/>'


def ring(color, width, x, h, r):
    return f'<circle fill="none" stroke="{color}" stroke-width="{num(width)}" cx="{num(x)}" cy="{num(HEIGHT - h)}" r="{num(r)}"/>'


def dashed(dashes):
    """A path of short level lines, each (left, y, width), every one told from the end of the last."""
    d, x, y = "", 0, 0
    for a, b, w in dashes:
        d += (f"m{num(a - x)} {num(b - y)}" if d else f"M{num(a)} {num(b)}") + f"h{num(w)}"
        x, y = round(a + float(num(w)), 1), b
    return d


def dashes(d):
    """The lines that dashed() made into a path, also when several paths were joined."""
    out, x, y = [], 0, 0
    for command, rest in re.findall(r"([Mmh])([^Mmh]*)", d):
        v = [float(n) for n in re.findall(r"-?(?:\d+\.?\d*|\.\d+)", rest)]
        if command == "h":
            out.append((x, y, v[0]))
            x = round(x + v[0], 1)
        else:
            x, y = v if command == "M" else (round(x + v[0], 1), round(y + v[1], 1))
    return out


def strips(color, tall, rects):
    """Many small boxes of one height, as one very short path. Each is (left, top, width)."""
    d = dashed((round(left, 1), round(HEIGHT - top + tall / 2, 1), w) for left, top, w in rects)
    return f'<path fill="none" stroke="{color}" stroke-width="{num(tall)}" d="{d}"/>' if d else ""


def spans(outline, h):
    """Where an outline is solid at one height: [(left, right), ...]."""
    xs = sorted(a[0] + (b[0] - a[0]) * (h - a[1]) / (b[1] - a[1])
                for a, b in zip(outline, outline[1:] + outline[:1]) if (a[1] <= h) != (b[1] <= h))
    return list(zip(xs[::2], xs[1::2]))


def scaled(svg, x, k):
    """A finished drawing made `k` times as large around its foot at x: for a landmark that was drawn too large or too small."""
    def path(d):
        out = []
        for command, rest in re.findall(r"([MLCQmhvaZz])([^MLCQmhvaZz]*)", d):
            v = [float(n) for n in re.findall(r"-?(?:\d+\.?\d*|\.\d+)", rest)]
            if command in "MLCQ":
                v = [x + (n - x) * k if i % 2 == 0 else HEIGHT - (HEIGHT - n) * k for i, n in enumerate(v)]
            elif command == "a":
                v = [n if i % 7 in (2, 3, 4) else n * k for i, n in enumerate(v)]
            else:
                v = [n * k for n in v]
            out.append(command + " ".join(num(n) for n in v))
        return "".join(out)
    svg = re.sub(r' d="([^"]*)"', lambda found: f' d="{path(found[1])}"', svg)
    return re.sub(r'stroke-width="([\d.]+)"', lambda found: f'stroke-width="{num(float(found[1]) * k)}"', svg)


# ---------------------------------------------------------------- facades and lights

def facade(color, outline, trim=None, floor=12, thick=2, sun=None, base=0, top=None):
    """A building: its outline, a sunlit side `sun` of its width wide in the next blue, and by day a line for every floor from `base` to `top`.
    sun=0 leaves the side out and floor=0 the lines. FAR has no sunlit side. Add glow() with the same outline for the night."""
    trim = trim or NEXT[color]
    sun = (0 if color == FAR else .3) if sun is None else sun
    low, high = min(h for _, h in outline), top or max(h for _, h in outline)
    out = poly(color, *outline)
    if sun:
        edge = sorted({h for _, h in outline} | {low + i * 12 for i in range(int((max(h for _, h in outline) - low) / 12) + 1)})
        # A hair inside every corner, where the width is clear.
        rows = [(spans(outline, h), h) for corner in edge for h in (corner - .01, corner + .01)]
        rows = [(row[0], h) for row, h in rows if row]
        out += poly(trim, *[(a, h) for (a, b), h in rows], *[(a + (b - a) * sun, h) for (a, b), h in rows[::-1]])
    if floor:
        dark, bright = [], []
        for i in range(int((high - max(low, base)) / floor)):
            h = high - (i + 1) * floor
            for a, b in spans(outline, h):
                if b - a > 8:
                    middle = a + (b - a) * sun
                    dark.append((middle + (0 if sun else 3), h, b - middle - (3 if sun else 6)))
                    bright.append((a + 3, h, middle - a - 3))
        out += by_day(strips(trim, thick, dark) + (strips(color, thick, [row for row in bright if row[2] > 2]) if sun else ""))
    return out


def lights(rows, tall=5, share=.5, warm=.15, day=None):
    """Windows, floor by floor: each row is [(left, top, width), ...]. At night about `share` of them are lit, some floors more and some
    less, and `warm` of those are warm. By day all of them are drawn in the colour `day`, or none."""
    pale, yellow = [], []
    for row in rows:
        mood = chance("floor", row)
        some = share * (.2 if mood < .15 else 1.6 if mood > .88 else .7 + .6 * mood)
        last = False
        for x, h, w in row:
            last = chance("window", x, h) < some + (.18 if last else -.1)  # Neighbours are often one room.
            if last:
                (yellow if chance("warm", x, h) < warm else pale).append((x, h, w))
    return (by_day(strips(day, tall, sum(rows, []))) if day else "") + by_night(strips(WINDOW, tall, pale) + strips(WARM, tall, yellow))


def glow(outline, share=.5, warm=.15, gap=9, floor=12, w=4, tall=5, margin=4, base=14, top=None, day=None):
    """Lit windows over the whole of an outline, from the height `base` up to `top`, one column every `gap` and one floor every `floor`.
    An office: warm=.08. Homes: warm=.35. `day` is the colour of all these windows by day, for buildings without facade() lines."""
    left, right = min(x for x, _ in outline), max(x for x, _ in outline)
    n = max(1, int((right - left - 2 * margin + gap - w) // gap))
    columns = [(left + right) / 2 + (i - (n - 1) / 2) * gap - w / 2 for i in range(n)]
    rows, h = [], (top or max(h for _, h in outline)) - 6
    while h - tall >= max(base, min(h for _, h in outline)):
        inside = [(max(a, c), min(b, d)) for a, b in spans(outline, h) for c, d in spans(outline, h - tall)]
        row = [(round(x, 1), round(h, 1), w) for x in columns if any(a + margin <= x and x + w <= b - margin for a, b in inside)]
        if row:
            rows.append(row)
        h -= floor
    return lights(rows, tall, share, warm, day)


def windows(x, h, cols, rows, dx=9, dy=11, w=4, tall=5, share=.75, warm=.2):
    """A small group of windows; (x, h) is the top left one."""
    return lights([[(x + c * dx, h - r * dy, w) for c in range(cols)] for r in range(rows)], tall, share, warm, FAR)


def lit(floors, gap=10, w=5, tall=5, share=.5, warm=.15):
    """The windows of a tower, floor by floor: (middle, half width, height of its window tops)."""
    counts = [(x, h, max(1, int((half * 2 - 8 + gap - w) // gap))) for x, half, h in floors]
    return lights([[(round(x + (c - (n - 1) / 2) * gap - w / 2, 1), round(h, 1), w) for c in range(n)] for x, h, n in counts], tall, share, warm, FAR)


def along(a, b, step=16):
    """Points on the straight line from a to b, both ends included, about `step` apart."""
    n = max(1, round(math.dist(a, b) / step))
    return [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)]


def lamps(spots, size=4, color=WARM):
    """Round lamps at night at a list of (x, height), as along() gives for a bridge or a roof."""
    d = "".join(f"M{num(x)} {num(HEIGHT - h)}h0" for x, h in spots)
    return by_night(f'<path fill="none" stroke="{color}" stroke-width="{num(size)}" stroke-linecap="round" d="{d}"/>')


def beacon(x, h):
    """The red aircraft light at the top of a tall tower, at night."""
    return lamps([(x, h)], 7, RED)


# ---------------------------------------------------------------- land, water and trees

def land(low=12, rise=150):
    """The strip in front: EDGE high at both ends, `low` in between, with the bank under it. Draw it last, and only water() after it."""
    a, b = rise, WIDTH - rise
    return shape(NEAR, f"M0 {-BANK} L0 {EDGE} C{a * .4} {EDGE} {a * .6} {low} {a} {low} L{b} {low} "
                       f"C{b + rise * .4} {low} {b + rise * .6} {EDGE} {WIDTH} {EDGE} L{WIDTH} {-BANK}Z")


def water(x0, x1, level=4, spots=()):
    """A river, lake or harbour in the land between x0 and x1, down to the edge of the picture, with ripples. At night each of `spots`,
    (x, width) of something bright on the shore and well inside the water, is mirrored in broken strips. Draw it after land()."""
    out = shape(WATER, f"M{x0} {level} L{x1} {level} L{x1 - 30} {-BANK} L{x0 + 30} {-BANK}Z")
    ripples = [(x0 + 40 + (x1 - x0 - 130) * chance("ripple", x0, i), level - 9 - i * 11 % 48, 18 + 26 * chance("long", x0, i)) for i in range(int((x1 - x0) / 60))]
    out += strips(FAR, 2.5, ripples)
    mirrored = [(x + (chance("drift", x, i) - .5) * w * .4 - w * long / 2, level - 7 - i * 9, w * long)
                for x, w in spots for i in range(5) for long in [(.9 - i * .12) * (.5 + .5 * chance("part", x, i))]]
    return out + by_night(strips(LIGHT, 2.5, mirrored) + strips(WARM, 2.5, [(x + w * .3, h, w * .35) for x, h, w in mirrored[1::3]]))


def trees(color, x0, x1, h, seed=1):
    """A row of round leafy crowns between x0 and x1, each with a sunlit edge by day. The row is low and round at both ends."""
    crowns, sunlit, x, i = "", "", x0, seed
    while x < x1:
        r = 11 + (i * 7) % 6
        top = h * (.72 + .28 * math.sin(math.pi * (x - x0) / (x1 - x0))) + (i * 5) % 9 - 4
        top = max(r + 3, top * min(1, .3 + min(x - x0, x1 - x) / 40))  # low at both ends, so the row ends round
        crowns += circle(color, x, top - r, r) + box(color, x - r, r * 2, top - r)
        sunlit += circle(NEXT[color], x - 2.5, top - r + 2.5, r)
        x, i = x + r * 1.45, i + 1
    return by_day(sunlit) + crowns


def firs(color, *trunks):
    """Conifers: (x, height)."""
    return "".join(poly(color, (x - h * .2, 0), (x - h * .09, h * .42), (x - h * .15, h * .42), (x, h), (x + h * .15, h * .42),
                        (x + h * .09, h * .42), (x + h * .2, 0)) for x, h in trunks)


def eaves(color, cx, low, high, half, ridge, lift=6):
    """A Chinese hipped roof with concave slopes and upturned corners, and rows of tiles by day."""
    tip = low + lift
    tiles = "".join(f"M{cx + ridge * t * .9} {high - 3} L{cx + half * .66 * t} {low + 3} " for t in (i / 4 - 1 for i in range(9)))
    roof = shape(color, f"M{cx - half} {tip} Q{cx - ridge - (half - ridge) * .35} {low + (high - low) * .28} {cx - ridge} {high} "
                        f"L{cx + ridge} {high} Q{cx + ridge + (half - ridge) * .35} {low + (high - low) * .28} {cx + half} {tip} "
                        f"Q{cx + half * .85} {low} {cx + half * .7} {low} L{cx - half * .7} {low} Q{cx - half * .85} {low} {cx - half} {tip}Z")
    return roof + by_day(stroke(NEXT[color], 1.8, tiles))
