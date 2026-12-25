"""Takes a night apart into layers, so that its lights can come on one after the other.

The layers are transparent and lie over each other, so the lights lose their place in the drawing. A light that stands behind something
dark is left out, and one that shows in part goes through a mask with the dark shapes in front of it.
"""
import math
import re

from .common import BANK, HEIGHT, LIGHT, NIGHT, RED, WARM, WIDTH, WINDOW, dashed, dashes, finish, join, still, trace

WAVE = 210  # The width of the slanted districts that light up in turn
DASHES = r"[Mmh\d .\-]*"  # A path of level lines only
WHOLE = f'x="0" y="0" width="{WIDTH}" height="{HEIGHT + BANK}"'


def lights_apart(name, drawing):
    """The night without what moves by itself: {file: drawing} for its four layers. -dark is without any light, -w1 and -w2 are the windows in
    two waves, and -mark is the lamps, beacons and outlines. A light is a thing in WINDOW, WARM or RED, or one in LIGHT that is drawn at
    night only. Windows are what strips() makes. The few that lie over an outline, and the reflections on water, come with -mark, so that
    they stay in front."""
    glow = "#glow"  # LIGHT that is there at night only
    svg = re.sub(r"<night>.*?</night>", lambda found: found[0].replace(NIGHT[LIGHT], glow), still(drawing))
    tags = re.findall(r"<[^>]+>", finish(svg, True))
    lit = [any(colour in tag for colour in (glow, NIGHT[WINDOW], NIGHT[WARM], NIGHT[RED])) for tag in tags]
    dark = [(i, piece) for i, tag in enumerate(tags) if not lit[i] for piece in map(Piece, pieces(tag))]
    layers, partly, lines = ["", "", ""], ([], [], []), []
    for i, tag in enumerate(tags):
        for light in map(Piece, pieces(tag) if lit[i] else []):
            before = [piece for at, piece in dark if at > i and light.meets(piece)]
            if before and all(any(piece.holds(*spot) for piece in before) for spot in light.spots):
                continue
            level = re.fullmatch(DASHES, light.d) and "linecap" not in tag
            if level and light.y < HEIGHT and not any(light.meets(line) for line in lines):
                layer = int((light.left + (HEIGHT - light.y) * .7) // WAVE) % 2
            else:
                layer = 2
                lines += [] if level or "linecap" in tag else [light]
            if before:
                partly[layer].append((light, before))
            else:
                layers[layer] += light.tag
    out = {f"{name}-dark": join("".join(tag for i, tag in enumerate(tags) if not lit[i]), NIGHT)}
    for end, layer, rest in zip(("w1", "w2", "mark"), layers, partly):
        body = tidy(layer)
        for i, group in enumerate(groups(rest)):
            ink = tidy("".join(re.sub(r'"#\w+"', '"#000"', piece.tag) for piece in {id(p): p for _, before in group for p in before}.values()))
            body += (f'<mask id="{name}-{end}-{i}" maskUnits="userSpaceOnUse" {WHOLE}><path fill="#fff" d="M0 0h{WIDTH}v{HEIGHT + BANK}H0z"/>{ink}</mask>'
                     f'<g mask="url(#{name}-{end}-{i})">{tidy("".join(light.tag for light, _ in group))}</g>')
        out[f"{name}-{end}"] = body.replace(glow, NIGHT[LIGHT])
    return out


def groups(lights):
    """Lights that can share a mask: nothing in it covers one that stands in front of it."""
    out = []
    for light, before in lights:
        for group in out:
            if not any(light.meets(p) and p not in before for _, others in group for p in others) and not any(
                    other.meets(p) and p not in others for other, others in group for p in before):
                group.append((light, before))
                break
        else:
            out.append([(light, before)])
    return out


def tidy(svg):
    """Joined into few paths, with level lines told from the end of the last one."""
    def short(found):
        return f'{found[1]} d="{dashed(dashes(found[2]))}"/>' if "linecap" not in found[1] and re.fullmatch(DASHES, found[2]) else found[0]
    return re.sub(r'(<path [^>]*?) d="([^"]*)"/>', short, join(svg, NIGHT))


def pieces(tag):
    """A finished element as one element for every piece of its path. One with holes stays whole."""
    path = re.fullmatch(r'(<path .*) d="([^"]*)"/>', tag)
    if not path or "evenodd" in tag:
        return [tag]
    if "linecap" not in tag and re.fullmatch(DASHES, path[2]):
        return [f'{path[1]} d="{dashed([dash])}"/>' for dash in dashes(path[2])]
    return [f'{path[1]} d="{d}"/>' for d in re.findall(r"M[^M]*", path[2])]


class Piece:
    """One shape of a finished drawing: its bounds, which points lie in it, and some spots spread over it."""

    def __init__(self, tag):
        facts = dict(re.findall(r'([\w-]+)="([^"]*)"', tag))
        self.tag, self.d, self.even = tag, facts.get("d", "a"), "fill-rule" in facts
        self.half = half = float(facts.get("stroke-width", 0)) / 2
        self.lines = outlines(self.d) if "d" in facts else [circle(*(float(facts[k]) for k in ("cx", "cy", "r")))]
        if half and "linecap" not in tag and re.fullmatch(DASHES, self.d):  # it ends square, so it is a box
            (x, y), (x1, _) = self.lines[0]
            self.lines, self.half, half = [[(x, y - half), (x1, y - half), (x1, y + half), (x, y + half)]], 0, 0
        xs, ys = zip(*(p for line in self.lines for p in line))
        self.left, self.top, self.right, self.foot = min(xs) - half, min(ys) - half, max(xs) + half, max(ys) + half
        self.y = (self.top + self.foot) / 2
        self._spots = None

    @property
    def spots(self):
        if self._spots is None:
            across, down = (max(5, min(80, math.ceil((b - a) / .6))) for a, b in ((self.left, self.right), (self.top, self.foot)))
            grid = [(self.left + (self.right - self.left) * (i + .5) / across, self.top + (self.foot - self.top) * (j + .5) / down)
                    for i in range(across) for j in range(down)]
            self._spots = [spot for spot in grid if self.holds(*spot)]
        return self._spots

    def meets(self, other):
        near = self.left < other.right and self.right > other.left and self.top < other.foot and self.foot > other.top
        return near and any(other.holds(*spot) for spot in self.spots)

    def holds(self, x, y):
        if not (self.left <= x <= self.right and self.top <= y <= self.foot):
            return False
        if self.half:
            return any(distance(x, y, *a, *b) < self.half for line in self.lines for a, b in zip(line, line[1:]))
        turns = 0
        for line in self.lines:
            for (x0, y0), (x1, y1) in zip(line, line[1:] + line[:1]):
                if (y0 <= y) != (y1 <= y) and x0 + (x1 - x0) * (y - y0) / (y1 - y0) > x:
                    turns += 1 if y1 > y0 else -1
        return turns % 2 == 1 if self.even else turns != 0


def outlines(d):
    """The lines of a path, as lists of points: one of level dashes, a box or circle, or one of M L C Q Z."""
    if re.fullmatch(DASHES, d):
        return [[(x, y), (x + w, y)] for x, y, w in dashes(d)]
    out = []
    for piece in re.findall(r"M[^M]*", d):
        n = [float(v) for v in re.findall(r"-?(?:\d+\.?\d*|\.\d+)", piece)]
        if "a" in piece:
            out.append(circle(n[0] + n[2], n[1], n[2]))
        elif "h" in piece:
            x, y, w, tall = n[:4]
            out.append([(x, y), (x + w, y), (x + w, y + tall), (x, y + tall)])
        else:
            line = trace(piece, 16)
            out.append(line + line[:1] if "Z" in piece else line)
    return out


def circle(x, y, r):
    return [(x + r * math.cos(math.tau * i / 48), y + r * math.sin(math.tau * i / 48)) for i in range(49)]


def distance(x, y, x0, y0, x1, y1):
    """From a point to the line between two others."""
    long = (x1 - x0) ** 2 + (y1 - y0) ** 2
    t = max(0, min(1, ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / long)) if long else 0
    return math.hypot(x - x0 - t * (x1 - x0), y - y0 - t * (y1 - y0))
