"""Draw the orders that fall onto the homepage's map: freight, groups of passengers and private flyers.

Usage: python3 scripts/draw_orders.py [id ...]
Writes public/art/orders/<id>.svg, or only the ids given.

Each drawing is 96 x 96 units, stands on y=92, is centred on x=48 and is lit from the top left.
A drawing is a stack of `outlined` groups. Each group gets one dark line around its whole silhouette, so the
colours inside stay clean when the picture is small.
"""
import itertools
import re
import sys
from collections import Counter
from dataclasses import dataclass
from pathlib import Path

ORDERS = Path(__file__).resolve().parent.parent / "public/art/orders"
INK, EDGE, BASE = "#0e1a30", 2.5, 92
DRAWINGS = {}
# The last nudge into the box: a shift to the right, and a scale around the middle of the base.
FIT = {"salmon": (0, .97), "wheat": (0, .95), "trumpets": (1, .97), "students": (.4, .97), "skiers": (-.5, .98),
       "hockeyfans": (0, .94), "family": (-1, 1), "band": (-.5, .97),
       "filmstar": (-7.5, 1), "executive": (-6, 1), "surgeon": (-6, 1), "chef": (-6, 1)}
serial = itertools.count()


# ---------------------------------------------------------------- SVG helpers

@dataclass
class Part:
    """One filled shape, or one stroked line when `width` is set. Only parts with `edge` count for the outline."""
    d: str
    color: str
    width: float = 0
    edge: bool = True
    alpha: float = 1
    cap: str = "round"

    def svg(self):
        fade = f' opacity="{num(self.alpha)}"' if self.alpha < 1 else ""
        if not self.width:
            return f'<path fill="{self.color}" d="{self.d}"{fade}/>'
        return stroke(self.d, self.color, self.width, self.cap, fade)


def num(v):
    return f"{v:.2f}".rstrip("0").rstrip(".") if isinstance(v, float) else str(v)


def tidy(d):
    """Shorten the numbers and the spaces of a path."""
    d = re.sub(r"-?\d+\.\d+", lambda m: f"{float(m[0]):.1f}".rstrip("0").rstrip("."), d)
    return re.sub(r"\s*([A-Za-z])\s*", r"\1", " ".join(d.split())).replace(" -", "-")


def stroke(d, color, width, cap="round", extra=""):
    """Round ends are the default, set once on the root element."""
    ends = "" if cap == "round" else f' stroke-linecap="{cap}"'
    return f'<path fill="none" stroke="{color}" stroke-width="{num(width)}"{ends} d="{d}"{extra}/>'


def solid(d, color):
    return Part(tidy(d), color)


def mark(d, color, alpha=1.0):
    """A shape inside the silhouette."""
    return Part(tidy(d), color, edge=False, alpha=alpha)


def limb(d, color, width, cap="round"):
    """A thick line that belongs to the silhouette."""
    return Part(tidy(d), color, width, cap=cap)


def line(d, color, width=1.0, alpha=1.0, cap="round"):
    return Part(tidy(d), color, width, edge=False, alpha=alpha, cap=cap)


def disc(x, y, rx, ry=None):
    ry = ry or rx
    return f"M{num(x - rx)} {num(y)}a{num(rx)} {num(ry)} 0 1 0 {num(2 * rx)} 0a{num(rx)} {num(ry)} 0 1 0 {num(-2 * rx)} 0z"


def poly(*points):
    return "M" + "L".join(f"{num(float(x))} {num(float(y))}" for x, y in points) + "z"


def bar(x, y, w, h, r=0.0):
    """A rectangle with rounded corners."""
    if not r:
        return f"M{x} {y}h{w}v{h}h{-w}z"
    return (f"M{x + r} {y}h{w - 2 * r}q{r} 0 {r} {r}v{h - 2 * r}q0 {r} {-r} {r}h{2 * r - w}"
            f"q{-r} 0 {-r} {-r}v{2 * r - h}q0 {-r} {r} {-r}z")


def mix(a, b, t):
    """Colour a moved towards colour b by t."""
    pairs = [(int(a[i:i + 2], 16), int(b[i:i + 2], 16)) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(p + (q - p) * t):02x}" for p, q in pairs)


def dark(color, t=.25):
    return mix(color, INK, t)


def light(color, t=.35):
    return mix(color, "#ffffff", t)


def outlined(*parts, x=0, y=0, scale=1.0, turn=0, flip=False):
    """The parts with one line around their joint silhouette. `parts` may hold nested lists.

    The shapes are painted twice: first with a wide dark stroke, then plain on top, which leaves its outer half."""
    parts = list(flatten(parts))
    shapes = "".join(p.svg() for p in parts)
    rims = "".join(stroke(p.d, INK, p.width + 2 * EDGE, p.cap) for p in parts if p.edge and p.width)
    name = f"g{next(serial)}"
    out = f'{rims}<g stroke="{INK}" stroke-width="{num(2 * EDGE)}"><g id="{name}">{shapes}</g></g><use href="#{name}"/>'
    moves = [f"translate({num(x)} {num(y)})"] if x or y else []
    moves += [f"rotate({num(turn)})"] if turn else []
    moves += [f"scale({num(-scale if flip else scale)} {num(scale)})"] if flip or scale != 1 else []
    return f'<g transform="{" ".join(moves)}">{out}</g>' if moves else out


def flatten(parts):
    for p in parts:
        if isinstance(p, Part):
            yield p
        elif p:
            yield from flatten(p)


def joined(pieces):
    """The strings of a drawing, which may be nested in lists."""
    return "".join(p if isinstance(p, str) else joined(p) for p in pieces)


def across(name, *stops):
    """A gradient from left to right. Stops are (offset, colour)."""
    return f'<linearGradient id="{name}">' + "".join(
        f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops) + "</linearGradient>"


def define(name, body):
    return f'<g id="{name}">{body}</g>'


def use(name, x, y, turn=0, scale=1.0):
    return (f'<use href="#{name}" transform="translate({num(x)} {num(y)})' + (f" rotate({num(turn)})" if turn else "")
            + (f" scale({num(scale)})" if scale != 1 else "") + '"/>')


def drawing(func):
    DRAWINGS[func.__name__] = func
    return func


def share(body):
    """Write paths that occur several times only once."""
    defs = ""
    for n, (path, times) in enumerate(Counter(re.findall(r"<path [^>]*/>", body)).items()):
        if times > 1 and (times - 1) * len(path) > 30 * (times + 1):
            body = body.replace(path, f'<use href="#p{n}"/>')
            defs += path.replace("<path ", f'<path id="p{n}" ')
    return (f"<defs>{defs}</defs>" if defs else "") + body


def save(name):
    """Ids get the file's name in front, so several drawings can be inlined in one page."""
    global serial
    serial = itertools.count()
    body = re.sub(r'(id="|url\(#|href="#)', rf"\1{name}-", share(joined(DRAWINGS[name]())))
    shift, scale = FIT.get(name, (0, 1))
    if name in FIT:
        x, y = 48 + shift - 48 * scale, BASE - BASE * scale
        body = f'<g transform="translate({num(float(x))} {num(float(y))}) scale({num(scale)})">{body}</g>'
    text = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" stroke-linecap="round" stroke-linejoin="round">'
            f"{body}</svg>\n")
    ORDERS.mkdir(parents=True, exist_ok=True)
    (ORDERS / f"{name}.svg").write_text(text)
    print(f"{name:12}{len(text):6}" + ("  over 6 KB" if len(text) > 6000 else ""))


# ---------------------------------------------------------------- boxes seen from a corner

@dataclass
class Box:
    """An isometric box. Its front corner stands on (x, y); a runs to the left, b to the right, h upwards.

    `at` takes fractions: u along the left side, v along the right side, w up."""
    x: float
    y: float
    a: float
    b: float
    h: float

    def at(self, u, v, w):
        return (self.x - self.a * u + self.b * v, self.y - (self.a * u + self.b * v) / 2 - self.h * w)

    def left(self, u0=0.0, u1=1.0, w0=0.0, w1=1.0):
        return poly(self.at(u0, 0, w0), self.at(u1, 0, w0), self.at(u1, 0, w1), self.at(u0, 0, w1))

    def right(self, v0=0.0, v1=1.0, w0=0.0, w1=1.0):
        return poly(self.at(0, v0, w0), self.at(0, v1, w0), self.at(0, v1, w1), self.at(0, v0, w1))

    def top(self, u0=0.0, u1=1.0, v0=0.0, v1=1.0, w=1.0):
        return poly(self.at(u0, v0, w), self.at(u1, v0, w), self.at(u1, v1, w), self.at(u0, v1, w))

    def faces(self, color, lid=None):
        return [solid(self.left(), color), solid(self.right(), dark(color, .28)),
                solid(self.top(), lid or light(color, .3))]


# ---------------------------------------------------------------- people

SKIN = ["#ffd9b8", "#f0b98d", "#c98a5b", "#8d5a3a", "#5f3b28"]


def head(skin, smile=True):
    """A face around (0, 0), radius 10."""
    ink = "#1c1522"
    return [solid(disc(-9.6, 1, 2.2) + disc(9.6, 1, 2.2), dark(skin, .12)), solid(disc(0, 0, 10, 10.4), skin),
            mark("M3-10C9-8 11-2 9.5 3C8 8 4 10.4-1 10.3C5 7 7-2 3-10z", INK, .13),
            mark(disc(-3.7, 1.2, 1.25, 1.5) + disc(3.7, 1.2, 1.25, 1.5), ink),
            line("M-2.6 5Q0 7.2 2.6 5", ink, 1.1) if smile else None]


def body(top, legs, feet, hem=35, shoes="#26304a", wide=11.0):
    """Trousers, shoes and torso under a head at (0, 0)."""
    w, f = wide, feet
    return [solid(f"M{-w + .5} {f}q0-5 5-5h{w - 6}v5zM{w - .5} {f}q0-5-5-5h{6 - w}v5z", shoes),
            solid(f"M{1 - w} {hem - 2}H{w - 1}L{w - 1.8} {f - 3.5}H1.2L0 {hem + 6}L-1.2 {f - 3.5}H{1.8 - w}z", legs),
            mark(f"M3 {hem}H{w - 1}L{w - 1.8} {f - 3.5}H4.5z", INK, .18),
            solid(f"M-4 9H4Q{w} 10 {w} 18L{w - .4} {hem}H{.4 - w}L{-w} 18Q{-w} 10-4 9z", top),
            mark(f"M4 9Q{w} 10 {w} 18L{w - .4} {hem}H4.500Q7.500 22 4 9z", INK, .16)]


def arm(d, sleeve, hand=None, skin="#f0b98d", width=6.2):
    """An arm along path d with a darker rim that parts it from the torso, and a hand at `hand`."""
    return [solid(disc(*hand, 3.3), skin) if hand else None, limb(d, dark(sleeve, .4), width + 1.6),
            line(d, sleeve, width)]


def crop(color):
    """Short hair."""
    return [solid("M-10.500 1C-13-10-7-14.500 1-14.500C9-14.500 12.500-9 10.500 1L8.500-4Q0-7.500-8.500-4z", color)]


def beanie(color, band, ball):
    return [solid(disc(0, -17, 4), ball), solid("M-10.500-4C-11-13-6-16 0-16C6-16 11-13 10.500-4z", color),
            mark("M3-15.500C8-15 11-12 10.500-4H6Q6-11 3-15.500z", INK, .16), limb("M-9.500-4.500Q0-7 9.500-4.500", band, 4.5)]


def person(x, feet, *parts, scale=1.0, base=BASE, flip=False):
    """Stand a figure drawn around its head's centre on the ground."""
    return outlined(*parts, x=x, y=base - feet * scale, scale=scale, flip=flip)


# ---------------------------------------------------------------- freight

@drawing
def parcels():
    card, tape = "#d9a066", "#f7e3bd"
    big, small = Box(51, 92, 41, 36, 38), Box(47, 45, 20, 18, 19)
    sides = [mark(big.left(.4, .62, .62, 1), tape), mark(big.top(.4, .62), tape),
             line("M51 92V54M51 54L10 33.500M51 54L87 36", light(card, .5), 1.1),
             mark(big.right(.44, .88, .16, .56), "#fff"), mark(big.right(.5, .66, .28, .46), "#e8434f"),
             line("M76 63L80.500 60.800M76 68L80.500 65.800", INK, 1.2, .55)]
    arrows = line("M18 71V61M14.500 62.200L18 58.500L21.500 65.800M26 75V65M22.500 66.200L26 62.500L29.500 69.800", dark(card, .55), 1.8)
    twine = "#e8434f"
    string = [line("M37 40V21L55 12M57 40V21L39 12", twine, 2.2),
              solid("M47 16C39 4 32 9 36 14C38 17 43 17 47 16C51 17 57 17 59 13C62 7 54 4 47 16z", twine),
              mark("M45 14.500C41 9 37 9 38.500 12C39.500 14 42 14.500 45 14.500zM49.500 14.300C53 9 57 8.500 56.500 11C56 13.500 53 14.300 49.500 14.300z", dark(twine, .35))]
    return [outlined(big.faces(card), sides, arrows), outlined(small.faces("#efc48a"), string)]


def fish(flesh, back, belly):
    """A salmon, nose to the left, 86 long, centred on (0, 0)."""
    return [solid("M-14-10L-2-20Q3-18 8-9zM16-6L22-13L24-5zM-16 9L-10 19L-1 10zM8 8L14 15L18 6z", dark(flesh, .3)),
            solid("M-43 1C-35-9-22-13.500-8-13.500C8-13 19-7 28-4L42-15C38-5 38 5 43 14L28 5C17 9 3 13.500-10 13C-25 12.500-36 8-43 1z", flesh),
            mark("M-43 1C-35-9-22-13.500-8-13.500C8-13 19-7 28-4L42-15Q39-8 39-3L28 0C15-3 3-7-10-7C-24-7-34-4-43 1z", back),
            mark("M-43 1C-32 5-22 7-10 7C4 7 16 4 28 2L28 5C17 9 3 13.500-10 13C-25 12.500-36 8-43 1z", belly),
            line("M-23-10.500Q-17 0-23 10.500", dark(flesh, .45), 1.8), line("M-42 2.500L-33 3.500", dark(flesh, .6), 1.4),
            mark(disc(-32, -2.5, 3), "#fff"), mark(disc(-32.4, -2.5, 1.7), INK),
            mark(disc(-10, -10, 1.1) + disc(-3, -10.5, 1.1) + disc(4, -8.8, 1.1) + disc(-7, -7.6, .9) + disc(11, -6.6, 1), dark(back, .5))]


@drawing
def salmon():
    tub = Box(48, 92, 42, 42, 20)
    ice = "M8 51L16 41L27 43L36 34L50 31L62 35L72 40L82 42L88 51L48 71z"
    shine = [mark("M16 41L27 43L20 51zM50 31L62 35L52 40zM72 40L82 42L76 49zM44 58L56 56L48 66zM24 55L34 53L32 60z", "#ffffff"),
             mark("M62 35L72 40L66 45zM56 56L68 54L58 63zM27 43L30 50L20 51z", "#9fd0ea")]
    tubs = [solid(tub.left(), "#f4f9fc"), solid(tub.right(), "#bcd3e2"), solid(ice, "#d5eefa"), shine,
            mark(tub.left(0, 1, .24, .5), "#19a7b8"), mark(tub.right(0, 1, .24, .5), "#0f7f93"),
            line("M7.500 51.700L48 72L88.500 51.700", "#fff", 2.6), mark(tub.left(.38, .62, .64, .82), "#8fb0c4")]
    colors = "#ff8a73", "#54718c", "#ffd9cb"
    return [outlined(tubs), outlined(fish(*colors), x=54, y=28, turn=24, scale=.86, flip=True),
            outlined(fish(*colors), x=46, y=45, turn=-13, scale=1.0)]


@drawing
def wheat():
    gold, jute = "#ffc632", "#c99b63"
    grains = [(y, side) for y in (-20, -26, -32, -38) for side in (-1, 1)]
    ear = outlined(
        limb("M0 0V-22", "#d9982a", 2.2), limb("M-3-42L-6-51M0-46V-54M3-42L6-51", "#e8ae35", 1.2),
        [solid(f"M0 {y + 2}C{7 * s} {y + 1} {8.5 * s} {y - 5} {5.5 * s} {y - 9}C{1.5 * s} {y - 7} 0 {y - 3} 0 {y + 2}z",
               gold if s < 0 else "#e59f1e") for y, s in grains],
        solid("M0-38C-4-41-4-46 0-49C4-46 4-41 0-38z", "#ffdf7a"))
    sack = [solid("M23 54C11 66 10 86 17 90.500Q48 94 79 90.500C86 86 85 66 73 54z", jute),
            mark("M62 54H73C85 66 86 86 79 90.500Q70 92 60 92C70 80 70 66 62 54z", INK, .2),
            line("M39 58C33 70 33 82 36 92M57 58C63 70 63 82 60 92", "#2f62c4", 3.4, cap="butt"),
            line("M20 70Q15 78 18 86M27 64Q24 68 23 73M75 72Q79 79 77 86", dark(jute, .4), 1.5),
            mark("M48 66C40 72 40 82 48 87C56 82 56 72 48 66z", light(jute, .5)), line("M48 69V84", dark(jute, .3), 1.4),
            limb("M24 53Q48 62 72 53", light(jute, .3), 8), line("M56 58.500Q66 57 72 53", jute, 8)]
    fan = [use("ear", 48 + a / 6, 57, a, .97 - abs(a) / 500) for a in (-52, 52, -35, 35, -18, 18, 0)]
    return ["<defs>", define("ear", ear), "</defs>", fan, outlined(sack)]


@drawing
def lobster():
    red, wood = "#f2402f", "#d3965a"
    claw = [solid("M-5 2C-17-4-19-24-8-36C-5-30-3-24 0-18C1-26 5-32 11-33C17-22 14-6 5 2z", red),
            mark("M2 2C10-8 13-20 11-33C17-22 14-6 5 2z", dark(red, .3)), mark("M-12-8C-14-16-13-23-9-28C-10-20-10-14-8-8z", "#ff8f7d"),
            line("M-4.500-23L-7-22M4-22L6.500-21", "#ffd9cf", 1.6)]
    animal = [limb("M42 24C36 12 26 8 14 13M54 24C60 12 70 8 82 13", red, 1.8),
              limb("M36 50Q22 54 21 42M60 50Q74 54 75 42", dark(red, .12), 7.5),
              solid("M48 16C51 22 62 28 62 42V60H34V42C34 28 45 22 48 16z", red),
              mark("M48 16C51 22 62 28 62 42V60H53Q58 36 48 16z", dark(red, .3)),
              line("M36 45Q48 39 60 45M48 24V41", dark(red, .45), 1.6), mark("M38 38Q39 31 44 27L42 38z", "#ff8f7d"),
              limb("M40 28L37.500 24M56 28L58.500 24", red, 3), solid(disc(37, 23, 3.3) + disc(59, 23, 3.3), "#fff"),
              mark(disc(37.4, 23, 1.8) + disc(59.4, 23, 1.8), INK)]
    barrel = [solid("M21 54Q48 64 75 54Q82 72 74 88Q48 96 22 88Q14 72 21 54z", "url(#stave)"),
              line("M35 59Q31 74 35 91M48 60V93M61 59Q65 74 61 91", dark(wood, .5), 1.4),
              line("M18.200 65Q48 76 77.800 65M19 82Q48 92 77 82", "#56657a", 4.6, cap="butt"),
              line("M18.500 63.800Q34 69 48 69.200M19.500 80.700Q34 85.500 48 85.700", "#a9b7c9", 1.3),
              limb("M21 54Q48 65 75 54", light(wood, .35), 5)]
    legs = limb("M35 54Q29 56 28 65M61 54Q67 56 68 65M41 57Q37 60 37 68M55 57Q59 60 59 68", red, 3)
    return [across("stave", (0, light(wood)), (.45, wood), (1, dark(wood, .45))), outlined(animal),
            outlined(claw, x=21, y=42, turn=-10, scale=.95), outlined(claw, x=75, y=42, turn=10, scale=.95, flip=True), outlined(barrel), outlined(legs)]


@drawing
def oranges():
    peel, pine = "#ff9416", "#e6bd84"
    crate = Box(48, 92, 41, 41, 24)
    spots = [(48, 31), (33, 36), (63, 36), (19, 45), (77, 45), (48, 42), (40, 21), (57, 23), (33, 49), (63, 49)]
    ball = [mark(disc(0, 0, 10.5), dark(peel, .3)), mark(disc(-1, -1, 9.3), peel), mark(disc(-3.8, -4, 3.4, 2.6), "#ffc873")]
    pile = outlined(solid("".join(disc(x, y, 10.5) for x, y in spots), peel))
    half = [solid(disc(0, 0, 13), peel), mark(disc(0, 0, 11), "#fff0cf"), mark(disc(0, 0, 9.4), "#ffb02e"),
            line("M-9.400 0H9.400M-4.700-8.100L4.700 8.100M4.700-8.100L-4.700 8.100", "#fff0cf", 1.9)]
    leaves = [solid("M42 13C36 3 25 3 20 9C26 17 36 18 42 13z", "#5fd05a"), line("M24 9.500Q33 10 40 13", "#2c8a3c", 1.4),
              solid("M42 13C43 5 50 2 57 4C56 11 50 15 42 13z", "#3faf4c")]
    planks = [(0, .42), (.56, 1)]
    sides = [solid(crate.left(), dark(pine, .65)), solid(crate.right(), dark(pine, .72)),
             [[mark(crate.left(0, 1, a, b), pine), mark(crate.right(0, 1, a, b), dark(pine, .28))] for a, b in planks],
             mark(crate.left(0, .13), light(pine, .4)), mark(crate.left(.87, 1), light(pine, .4)),
             mark(crate.right(0, .13), dark(pine, .1)), mark(crate.right(.87, 1), dark(pine, .1))]
    return ["<defs>", define("ball", "".join(p.svg() for p in ball)), "</defs>", pile, [use("ball", x, y) for x, y in spots],
            outlined(leaves), outlined(half, x=48, y=54, turn=12), outlined(sides)]


@drawing
def coffee():
    red, roast = "#d8343c", "#7a4526"
    bean = outlined(solid(disc(0, 0, 11, 8), roast), mark("M-9.500-4C-5-9 5-9 9.500-4C4-5.500-4-5.500-9.500-4z", light(roast, .3)),
                    line("M-10 1C-4-4 3 5 10-1", dark(roast, .75), 2.4))
    heap = [(34, 38, 20), (62, 37, -30), (48, 30, 70), (30, 47, -25), (66, 47, 25), (40, 23, -20), (56, 24, 30), (48, 42, -10)]
    scoop = [limb("M66 34L82 9", "#c3cfdb", 5.5), line("M65 33L80.500 9", "#fff", 1.6), solid(disc(83, 8, 4.4), "#c3cfdb"), mark(disc(83, 8, 1.7), INK)]
    tin = [solid("M19 48Q48 62 77 48V85Q48 99 19 85z", "url(#tin)"),
           mark("M19 57Q48 71 77 57V79Q48 93 19 79z", "#fff3dc"), mark("M62 62.500Q71 60.500 77 57V79Q71 82.500 62 84.500z", INK, .16),
           mark(disc(46, 74, 9.5, 7), roast), line("M37 75C42 70 50 79 55 73", "#fff3dc", 2.4),
           limb("M19 48Q48 62 77 48", "#e9eef4", 4), line("M56 54.500Q69 52.500 77 48", "#94a5b8", 4)]
    return ["<defs>", define("bean", bean), across("tin", (0, dark(red, .15)), (.22, light(red, .3)), (.5, red), (1, dark(red, .45))),
            "</defs>", outlined(scoop), [use("bean", *spot, scale=1.05) for spot in heap], outlined(tin),
            use("bean", 82, 84, -24, .9), use("bean", 13, 85, 28, .8)]


@drawing
def spacesuits():
    white, shell = "#f7fafd", "#66758c"
    case = Box(48, 92, 42, 42, 22)

    def helmet(r):
        return [solid(disc(0, 0, r), white), mark(f"M{r * .3} {-r * .95}A{r} {r} 0 0 1 {-r * .3} {r * .95}Q{r * .9} {r * .5} {r * .3} {-r * .95}z", INK, .16),
                mark(disc(0, r * .08, r * .8, r * .66), INK), mark(disc(0, r * .08, r * .7, r * .56), "url(#visor)"),
                line(f"M{-r * .48} {-r * .02}Q{-r * .4} {-r * .28} {-r * .12} {-r * .32}", "#fff", r * .13)]
    spare = outlined(limb("M-9 14H9", "#e8434f", 5), helmet(14), x=74, y=35)
    suit = [solid("M20 62V50Q21 41 32 39H50Q61 41 62 50V66H20z", white), mark("M52 39.500Q61 41 62 50V66H50Q56 52 52 39.500z", INK, .16),
            mark(bar(30, 47, 22, 13, 2.5), "#c7d3df"), mark(disc(35, 52, 2), "#e8434f"), mark(disc(41, 52, 2), "#2f7de1"), line("M46 50.500V56M49 50.500V56", INK, 1.5)]
    arms = [limb("M23 48Q10 51 13 64M59 48Q72 51 69 64", white, 9), line("M10.500 56L17 54.500M71.500 56L65 54.500", "#e8434f", 3, cap="butt"),
            solid(disc(13.500, 67, 5.6) + disc(68.500, 67, 5.6), "#ffb52e"), line("M11.500 68.500V71M15 69V71.500M67 69V71.500M70.500 68.500V71", "#a8650c", 1.2)]
    box = [solid(case.left(), shell), solid(case.right(), dark(shell, .35)), line("M7.500 50.700L48 71L88.500 50.700", light(shell, .55), 2.6),
           mark(case.left(0, 1, .3, .5), "#ffce3a"), mark(case.right(0, 1, .3, .5), "#c9921a"),
           mark(case.left(0, .1), light(shell, .6)), mark(case.right(0, .1), light(shell, .25)), mark(case.left(.9, 1), light(shell, .6)), mark(case.right(.9, 1), light(shell, .25)),
           mark(case.right(.4, .6, .52, .85), "#dfe7ef")]
    rim = outlined(solid(case.top(), "#2b3547"))
    visor = across("visor", (0, "#ffe08a"), (.5, "#f7a325"), (1, "#a24d12"))
    return [visor, rim, spare, outlined(suit),
            outlined(limb("M-10 19H10", "#e8434f", 6), helmet(19.5), x=41, y=23), outlined(box), outlined(arms)]


@drawing
def medicine():
    shell, amber = "#14b8a6", "#f28a1c"
    case = Box(48, 92, 41, 41, 24)

    def cross(face):
        return [mark(face(.4, .6, .16, .84), "#fff"), mark(face(.27, .73, .38, .62), "#fff")]
    box = [solid(case.left(), shell), solid(case.right(), dark(shell, .3)), cross(case.left), cross(case.right),
           line("M8.500 48.200L48 68L87.500 48.200", light(shell, .65), 2.6)]
    pills = [solid(bar(22, 22, 30, 40, 5), amber), mark("M42 22H47Q52 22 52 27V62H42z", INK, .18), mark(bar(22, 34, 30, 17), "#fff"),
             mark(bar(42, 34, 10, 17), "#d5dee8"), line("M27 40H39M27 45H35", "#8ea2b8", 2.2), mark(bar(25, 25, 3.5, 7, 1.7), "#ffd49a"),
             solid(bar(19, 10, 36, 14, 4), "#f7fafd"), mark("M44 10H51Q55 10 55 14V20Q55 24 51 24H44z", INK, .15),
             line("M25 14V20M31 14V20M37 14V20M43 14V20M49 14V20", "#aebccb", 1.6)]
    syrup = [solid("M63 24H73V30Q82 33 82 40V62H54V40Q54 33 63 30z", "#5a4fd0"), mark("M70 30H73Q82 33 82 40V62H70z", INK, .2),
             mark(bar(60, 41, 17, 13, 1.5), "#fff"), mark("M68.500 43.500C66 47 65.500 48 65.500 49.300A3 3 0 0 0 71.500 49.300C71.500 48 71 47 68.500 43.500z", "#e8434f"),
             solid(bar(61, 14, 14, 11, 2.5), "#2b3547"), line("M58 38V44", "#a79ff5", 2)]
    capsule = [solid(bar(-15, -7, 30, 14, 7), "#fff"), mark("M0-7H8A7 7 0 0 1 8 7H0z", "#e8434f"), mark("M-14 2Q-12 7-8 7H8Q13 7 14 2z", INK, .16),
               line("M-9-3.500H-3M3-3.500H8", "#fff", 1.8, .8)]
    return [outlined(solid(case.top(), "#0b4f55")), outlined(syrup), outlined(pills), outlined(capsule, x=52, y=60, turn=-22), outlined(box)]


@drawing
def books():
    shell = "#ffc21f"
    crate = Box(47, 92, 40, 41, 26)
    # Each book: where it starts along the crate, how thick and how tall it is, and its colour.
    shelf = [(31, 8, 42, "#2f7de1"), (24, 7, 50, "#e8434f"), (15, 9, 40, "#f4f1ea"), (8, 7, 56, "#7b4fc9"), (0, 8, 47, "#17a589")]
    row = []
    for start, thick, tall, color in shelf:
        book = Box(47 - start, 92 - start / 2, thick, 34, tall)
        row.append(outlined(
            solid(book.left(), light(color, .12)), solid(book.right(), dark(color, .22)), solid(book.top(), color),
            mark(book.top(.18, .82, .06, 1), "#fff6df"), line(f"M{book.x - thick / 2:.1f} {book.y - tall + 6 - thick / 4:.1f}v7", "#ffe08a" if color != "#f4f1ea" else "#e8434f", 2.6, cap="butt")))
    cover = Box(47, 92, 8, 34, 47)
    badge = mark(cover.right(.22, .78, .62, .86), "#ffe08a")
    holes = [[mark(crate.left(u, u + .15, w, w + .24), dark(shell, .72)), mark(crate.right(u, u + .15, w, w + .24), dark(shell, .8))]
             for u in (.1, .32, .54, .76) for w in (.16, .52)]
    box = [solid(crate.left(), shell), solid(crate.right(), dark(shell, .26)), holes,
           line("M8.500 46.800L47 66L86.500 46.300", light(shell, .55), 3)]
    return [outlined(solid(crate.top(), "#6b4a08")), row, badge.svg(), outlined(box)]


@drawing
def bagels():
    crust, straw, blue = "#e3933c", "#d8a463", "#2f7de1"
    seeds = "M-11-3L-9.500-5M-6-9.500L-4-10M3-11L5-10.500M9.500-6L10.500-4M11.500 2L11 4M-11.500 4L-10.500 6M-5 9.500L-3 10.500M5 9.500L7 8.500M-8-.5L-8 1.500M7.500-1.500L8.500 0"
    bagel = outlined(
        solid(disc(0, 0, 16.5, 15.5), dark(crust, .28)), mark(disc(-.8, -1, 15.2, 14), crust), mark(disc(-1.5, -2, 12, 10.6), light(crust, .28)),
        mark(disc(-1, -1, 9, 7.8), crust), mark(disc(0, 0, 5.4, 4.8), INK), mark("M-5 1.500Q0-2 5 1.500Q4 4.800 0 4.800Q-4 4.800-5 1.500z", "#8a4b18"),
        line(seeds, "#fff3d6", 1.9))
    weave = "".join(f"M{x} {y}q3.500 3.500 7 0" for y, xs in ((67, range(18, 74, 8)), (74, range(22, 70, 8)), (81, range(19, 74, 8)), (87.5, range(25, 68, 8))) for x in xs)
    basket = [solid("M13 58H83L75 88Q74 92 70 92H26Q22 92 21 88z", straw), mark("M66 58H83L75 88Q74 92 70 92H60z", INK, .16),
              line(weave, dark(straw, .5), 2.2), limb("M13 58H83", light(straw, .3), 6.5),
              line("M14 60L18 56M22 60L26 56M70 60L74 56M78 60L82 56", dark(straw, .4), 1.6)]
    cloth = [solid("M27 53H69L62 66L48 80L34 66z", "#f7fafd"), mark("M27 53H34L55 73L51.500 76.500zM42 53H49L62 66L58.500 69.500zM69 53H62L41 73L44.500 76.500zM54 53H47L34 66L37.500 69.500z", blue, .6)]
    return ["<defs>", define("bagel", bagel), "</defs>", use("bagel", 48, 20.500), use("bagel", 24, 41, -20), use("bagel", 72, 41, 25),
            outlined(basket), outlined(cloth), use("bagel", 48, 47, 8, 1.04)]


def trumpet():
    """Side view, mouthpiece on the left and bell on the right, 88 long, centred on (0, 0)."""
    brass, deep, shine = "#ffc42e", "#c07f10", "#fff2b8"
    return [limb("M-41-5H-24M-20-5H17Q23-5 23 1T17 7H-20Q-26 7-26 1T-20-5", brass, 4.6), limb("M-43-5H-39", "#dfe7ef", 6.5, cap="butt"),
            solid("M8-7.500C24-7.500 32-10 41-19Q45-5 41 9C32 0 24-2.500 8-2.500z", brass), mark("M12-4C28-3 35 0 41 9L41-3Q30-4 12-4z", deep, .75),
            solid(disc(41, -5, 3.4, 14.5), light(brass, .3)), mark(disc(41.8, -5, 2, 11), deep),
            [[solid(bar(x, -12, 6.4, 24, 1.5), brass), mark(bar(x + 4, -12, 2.4, 24), deep, .6), limb(f"M{x + 3.2}-15V-18", "#dfe7ef", 2.4), solid(bar(x - .3, -20, 7, 3.2, 1.2), "#f7fafd")]
             for x in (-12, -4.5, 3)],
            line("M-36-6.300H-15M14-6.300Q27-7 36-13M-22 5.800H-14M12 5.800H18", shine, 1.3)]


@drawing
def trumpets():
    hide, velvet = "#5d3a8e", "#e0324b"
    tray = Box(48, 92, 42, 42, 17)
    lid = [solid("M4 51L46 30L49 6Q49 3 46 4L8 22Q4 24 4 28z", dark(hide, .2)), mark("M8.500 45.500L42.500 28.500L44.500 9.500L11 25.500Q8.500 27 8.500 29z", dark(velvet, .3)),
           line("M14 40V30M22 36V25.500M30 32V21.500M38 28V17.500", velvet, 3)]
    inside = [solid(tray.top(), hide), mark(tray.top(.07, .93, .07, .93), velvet), mark(tray.top(.07, .93, .6, .93), dark(velvet, .25))]
    box = [solid(tray.left(), hide), solid(tray.right(), dark(hide, .35)), line("M7.500 54.700L48 75L88.500 54.700", "#ffc42e", 2.4),
           mark(tray.left(.04, .15, .1, .5), "#ffc42e"), mark(tray.right(.04, .15, .1, .5), "#c98a1c"), mark(tray.left(.85, .96, .1, .5), "#ffc42e"), mark(tray.right(.85, .96, .1, .5), "#c98a1c"),
           mark(tray.right(.42, .58, .5, 1), "#ffc42e"), line("M20 72.500Q20 79 25 81.500T31 78", "#ffc42e", 2.4)]
    return [f'<defs>{define("horn", outlined(trumpet()))}</defs>', outlined(lid), outlined(inside),
            use("horn", 54, 36, -38, .86), use("horn", 45, 54, -20, .96), outlined(box)]


# ---------------------------------------------------------------- passengers

@drawing
def students():
    def straps(color):
        return line("M-7 10.500Q-8.500 18-7.500 27M7 10.500Q8.500 18 7.500 27", color, 3.2, cap="butt")

    def pack(color):
        return [solid(bar(-15, 9, 30, 27, 8), color), mark(bar(-15, 24, 30, 12, 6), INK, .2)]

    hijab = "#2bb3a3"
    reader = person(
        18, 58, pack("#ff7a59"), body("#f4f1ea", "#7a4fa3", 58, hem=40), straps("#ff7a59"),
        head(SKIN[1]), solid("M-11.500 2C-12.500-9-7-13.500 0-13.500C7-13.500 12.500-9 11.500 2C12 9 9 16 0 17C-9 16-12 9-11.500 2zM-8 1C-8 6-4 9.500 0 9.500C4 9.500 8 6 8 1C8-5 5-8 0-8C-5-8-8-5-8 1z", hijab),
        mark("M3-13C9-12 12.500-7 11.500 2C12 9 9 16 1 17C9 11 10-3 3-13z", INK, .16),
        solid("M-9 24L7 22L9 35L-7 37z", "#ffcf3f"), line("M-6.500 34.500L8 32.800", "#fff", 2), 
        arm("M-11 17Q-15 27-6 31", "#f4f1ea", (-4, 31), SKIN[1]))
    tall = person(
        75, 64, pack("#3fc1f0"), body("#e8434f", "#33466e", 64, shoes="#fff"), straps("#1b7fb8"),
        head(SKIN[4]), solid("M-10.500 1C-13-10-7-14.500 1-14.500C9-14.500 12.500-9 10.500 1L8.500-4Q0-7.500-8.500-4z", "#1d1a22"),
        arm("M10 17Q15 26 14.500 35", "#e8434f", (14.5, 38), SKIN[4]),
        arm("M-10 17Q-15 8-16-1", "#e8434f", (-16, -4), SKIN[4]))
    # The one in front looks away, so the backpack shows whole.
    front = person(
        46, 53, body("#5b8def", "#d8b27a", 53, hem=36, shoes="#e8434f"),
        arm("M-11 17Q-16 25-15 33", "#5b8def", (-15, 35), SKIN[0]), arm("M11 17Q16 25 15 33", "#5b8def", (15, 35), SKIN[0]),
        solid(disc(0, 0, 10, 10.4), SKIN[0]),
        solid("M-10.500 4C-13-9-8-13-1-13C8-13.500 13-8 10.500 4Q5 9 0 8.500Q-6 9-10.500 4z", "#d9682b"),
        solid("M4-12C8-20 17-17 15-9C14.500-4 18 0 14 5C10 0 13-7 4-12z", "#d9682b"), line("M5-11L9-8", "#ffcf3f", 2.6),
        limb("M-4 9V6.500H4V9", "#c98a00", 2.4), solid(bar(-12, 9, 24, 30, 8), "#ffc53a"),
        mark("M4 9Q12 9 12 17V31Q12 39 4 39Q9 24 4 9z", INK, .16),
        mark(bar(-8.5, 23, 17, 12, 3.5), "#ffe08a"), line("M-8.500 27H8.500M-10 18Q0 21 10 18", "#c98a00", 1.6), line("M3 27V30", "#e8434f", 2))
    return [reader, tall, front]


@drawing
def skiers():
    lens = across("lens", (0, "#ffe27a"), (.5, "#ff7a3d"), (1, "#a12b86"))

    def goggles(y=0, strap="#fff"):
        return [solid(f"M-10.500 {y - 4.5}H10.500V{y + 2.5}Q9 {y + 4.5} 5 {y + 4.5}Q2 {y + 4.5} 0 {y + 2}Q-2 {y + 4.5}-5 {y + 4.5}Q-9 {y + 4.5}-10.500 {y + 2.5}z", strap),
                mark(f"M-8.500 {y - 2.8}H8.500V{y + 1.5}Q7 {y + 2.8} 5 {y + 2.8}Q2 {y + 2.8} 0 {y}Q-2 {y + 2.8}-5 {y + 2.8}Q-7 {y + 2.8}-8.500 {y + 1.5}z", "url(#lens)"),
                line(f"M-6 {y + .6}L-3.500 {y - 1.6}", "#fff", 1.4)]

    def helmet(color):
        return [solid("M-11.500 4C-13-9-8-14.500 0-14.500C8-14.500 13-9 11.500 4L8 6V-4H-8V6z", color),
                mark("M3-14.200C9-13 12.800-8 11.500 4L8 6V-4Q8-10 3-14.200z", INK, .16), line("M-3-14V-9M1-14.200V-9", dark(color, .4), 1.7)]

    def skis(x, feet, color, lean):
        return [[limb(f"M{x + d} {feet - 1}V-18Q{x + d}-23 {x + d + lean}-25", c, 4) for d, c in ((5, dark(color, .25)), (0, color))],
                line(f"M{x} {feet - 2}V46M{x} 2V-15", light(color, .6), 1.4)]

    pink, cyan, gold = "#ec3f8e", "#1fb4e8", "#ffc21f"
    left = person(23, 60, skis(-17, 60, "#ffc21f", 3), body(pink, "#f4f7fb", 60, shoes="#2c3650", wide=11.5), line("M0 11V34", dark(pink, .4), 1.3), limb("M-5 11.500H5", dark(pink, .3), 4),
                  head(SKIN[1]), helmet("#ffffff"), goggles(0, pink), arm("M11 18Q15 27 13 34", pink, (13, 36), INK), arm("M-11 18Q-17 22-15 27", pink, (-15, 28.5), "#3b4663"))
    right = person(73, 62, skis(12.500, 62, "#ff5a3c", -3), body(cyan, "#33406b", 62, shoes="#fff", wide=11.5), line("M0 11V34", dark(cyan, .4), 1.3), limb("M-5 11.500H5", dark(cyan, .3), 4),
                   head(SKIN[3]), helmet("#ff5a3c"), goggles(), arm("M-11 18Q-15 27-13 34", cyan, (-13, 36), INK), arm("M11 18Q18 22 16 27", cyan, (16.5, 28.5), "#3b4663"))
    front = person(48, 52, limb("M-17 51L-14 22M17 51L14 22", "#c3cfdb", 2.2), line("M-19.500 47.500H-14M14 47.500H19.500", "#c3cfdb", 1.8),
                   body(gold, "#e8434f", 52, hem=33, shoes="#33406b"), mark("M-11 21H11V26.500H-11z", "#fff"), limb("M-6 11.500H6", "#e8434f", 4.500),
                   head(SKIN[0]), beanie("#7b4fc9", "#fff", "#fff"), goggles(-7.5), arm("M-11 17Q-17 21-14.500 25", gold, (-14.500, 25), "#33406b"), arm("M11 17Q17 21 14.500 25", gold, (14.500, 25), "#33406b"))
    return [lens, left, right, front]


@drawing
def hockeyfans():
    violet, gold = "#7a3fd0", "#ffca2b"

    def jersey(feet, hem=36, wide=12):
        return [body(violet, "#3f5478", feet, hem=hem, shoes="#f4f7fb", wide=wide), mark(f"M{-wide} {hem - 9}H{wide}V{hem - 3}H{-wide}z", gold),
                line(f"M{1 - wide} {hem - 6}H{wide - 1}", "#fff", 2, cap="butt"), solid("M-5 9L0 15L5 9z", "#fff")]

    def sleeve(d, band, hand, skin):
        return [arm(d, violet, hand, skin, 6.6), line(band, gold, 3, cap="butt")]
    paint = line("M-7.500 3.500L-5 4.500M5 4.500L7.500 3.500", violet, 1.8)
    left = person(20, 61, jersey(61), head(SKIN[2]), paint, solid("M-10.500 6C-15-8-9-14.500 0-14.500C9-14.500 15-8 10.500 6L8.500-4Q2-4-1-8Q-4-4-8.500-3z", "#33211c"),
                  sleeve("M11 18Q15 27 14 34", "M10.500 28H18", (14, 37), SKIN[2]),
                  limb("M-14.500 57V-17Q-14.500-24-6-25", "#f0a94a", 4), line("M-14.500-14V-17Q-14.500-24-6-25", "#f4f7fb", 4, cap="butt"), line("M-14.500 55V50", "#f4f7fb", 4, cap="butt"),
                  sleeve("M-11 18Q-17 25-15 20", "M-18.500 21.500L-13 25", (-14.500, 16), SKIN[2]))
    flag = [limb("M15 24L16-22", "#f0a94a", 2.4), solid("M16.500-24L-6-18.500L16-10z", gold), line("M4-18.200L12.500-17", violet, 2.8)]
    right = person(75.5, 61, flag, jersey(61), limb("M-7 12Q0 17 7 12", gold, 6), limb("M5 14V29", gold, 6), line("M2 20H8M2 25.500H8", violet, 2.4, cap="butt"),
                   head(SKIN[4]), beanie(violet, gold, "#fff"), sleeve("M-11 18Q-15 27-14 34", "M-18 28H-10.500", (-14, 37), SKIN[4]), sleeve("M11 18Q17 22 15.500 14", "M12.500 20H19", (15.500, 11), SKIN[4]))
    scarf = [limb("M-17-5V-24Q0-17 17-24V-5", gold, 7, cap="butt"), line("M-11-26L-9.500-17M-4-24V-15M4-24V-15M11-26L9.500-17M-20.500-12H-13.500M20.500-12H13.500", violet, 3.2, cap="butt")]
    front = person(48, 52, jersey(52, 34), limb("M-10 17Q-18 10-17-14M10 17Q18 10 17-14", violet, 6.6), line("M-20.500 3H-14M14 3H20.500", gold, 3, cap="butt"),
                   head(SKIN[0]), mark("M-3.500 4.500Q0 5.500 3.500 4.500Q2.500 8.500 0 8.500T-3.500 4.500z", "#8c2333"), line("M-7.800 3.500L-5.800 4.300M5.800 4.300L7.800 3.500", violet, 1.8), crop("#a8452a"), scarf,
                   solid(disc(-17, -22, 3.6) + disc(17, -22, 3.6), SKIN[0]))
    return [left, right, front]


@drawing
def tourists():
    straw, case = "#ffd766", "#ff7a2f"
    guest = person(
        24, 59, solid("M-10-2C-15 8-14 16-12 20H12C14 16 15 8 10-2z", "#5b3322"), body("#ff6f91", SKIN[1], 59, hem=38, shoes="#fff"),
        solid("M-10 22L-13.500 46Q0 50 13.500 46L10 22z", "#ff6f91"), mark("M-9 30L-6 27M0 36", "#fff"), line("M-7 28V28M2 25V25M6 34V34M-3 37V37M-9 41V41M7 42V42", "#fff", 3.2),
        head(SKIN[1]), solid(disc(0, -6, 19, 5.6), straw), solid("M-10-7C-10-17-5-18 0-18C5-18 10-17 10-7Q0-3-10-7z", straw),
        line("M-10-7.500Q0-3.500 10-7.500", "#e8434f", 3.4), mark("M5-17.500C9-16 10-13 10-7Q15-7 19-6Q14-1 3-.6Q8-8 5-17.500z", INK, .14),
        arm("M-10 17Q-16 24-13 33", SKIN[1], (-13, 34), SKIN[1], 5), arm("M10 17Q15 26 13 34", SKIN[1], (13, 35), SKIN[1], 5))
    shirt = "#19b5c9"
    camera = [line("M-7 10L-4 22M7 10L4 22", INK, 1.6), solid("M-10 19H-5L-3.500 16.500H3.500L5 19H10V31H-10z", "#2b3547"), mark("M-10 21.500H10V24H-10z", "#8797ab"), mark(disc(0, 25, 5), "#dfe7ef"), mark(disc(0, 25, 3.5), "#2f7de1"), mark(disc(-1.2, 23.8, 1.1) + disc(7.500, 20.5, 1), "#fff")]
    snapper = person(
        53, 63, body(shirt, "#f1dfb8", 63, hem=38, shoes="#7a4526"), solid("M-9.500 50H-1V58H-8.800zM1 50H9.500L8.800 58H1z", SKIN[3]),
        line("M-7 17V17M-7 34V34M7 35V35M8 17V17M1 35.500V35.500", "#ffe27a", 3.6), head(SKIN[3]), solid("M-9.500-5C-9-14-5-15 0-15C5-15 9-14 9.500-5L14-1Q0-6-14-1z", "#f7fafd"), line("M-9.300-6.500Q0-9 9.300-6.500", shirt, 2.2),
        camera, arm("M-11 17Q-18 26-10.500 27", shirt, (-10, 27), SKIN[3]), arm("M11 17Q18 26 10.500 27", shirt, (10, 27), SKIN[3]))
    bag = outlined(limb("M72 56V44H84V56", "#c3cfdb", 2.4), solid(bar(65, 55, 27, 33, 5), case), solid(disc(71, 89.5, 2.6) + disc(86, 89.5, 2.6), "#3b4663"), mark("M84 55H87Q92 55 92 60V83Q92 88 87 88H84z", INK, .18),
                   line("M71 60V83M77.500 60V83M84 60V83", dark(case, .3), 1.7), mark(disc(74, 67, 4.2), "#fff"), mark(disc(74, 67, 2.5), "#19b5c9"), mark(bar(80, 73, 8, 6, 1), "#ffe27a"))
    return [guest, snapper, bag]


@drawing
def family():
    green, rose, navy = "#35b56a", "#f2577a", "#33466e"
    dad = person(
        66, 53, body("#ffb52e", navy, 53, hem=33, shoes="#7a4526"),
        solid("M-8-9C-9-22-6-25 0-25C6-25 9-22 8-9z", rose),
        solid(disc(0, -31, 7.6), SKIN[2]), solid("M-8-30C-9-38-4-40.500 0-40.500C4-40.500 9-38 8-30Q4-35.500-2-35.500Q-6-35-8-30z", "#2a1a1f"), solid(disc(-7, -40, 3.4) + disc(7, -40, 3.4), "#2a1a1f"),
        mark(disc(-2.8, -30, 1) + disc(2.8, -30, 1), "#1c1522"), line("M-2-27Q0-25.500 2-27", "#1c1522", 1),
        head(SKIN[2]), crop("#2a1a1f"), mark("M-9.500 2Q-6 5 0 4.200Q6 5 9.500 2C8 8 4 10.500 0 10.500C-4 10.500-8 8-9.500 2z", "#2a1a1f"), line("M-2.600 6Q0 7.600 2.600 6", "#fff", 1.3),
        limb("M-10-7Q-12 4-10 14M10-7Q12 4 10 14", "#5b8def", 5), solid(disc(-10, 16, 3.2) + disc(10, 16, 3.2), "#fff"), solid(disc(-6, -9, 2.8) + disc(6, -9, 2.8), SKIN[2]),
        arm("M-11 20Q-18 28-13 18", "#ffb52e", (-12, 13), SKIN[2]), arm("M11 20Q18 28 13 18", "#ffb52e", (12, 13), SKIN[2]), scale=.9)
    mum = person(
        22, 60, solid("M-10-4C-16 6-14 18-10 20H10C14 18 16 6 10-4z", "#8a3b1e"), body(green, "#f4f1ea", 60, hem=38, shoes="#e8434f"), head(SKIN[0]),
        solid("M-11 3C-14-9-8-14.500 0-14.500C8-14.500 14-9 11 3Q9-5 3-9Q-4-4-9-4z", "#8a3b1e"), line("M-9 27L10 13", "#7a4526", 2.4), solid(bar(-15, 26, 10, 11, 2.5), "#a8652f"),
        arm("M-11 18Q-16 25-11 30", green, (-9, 31), SKIN[0]), arm("M11 18Q15 27 17 34", green, (18, 37), SKIN[0]), scale=.98)
    kid = person(
        45, 41, body("#ffe27a", "#5b8def", 41, hem=26, shoes="#e8434f", wide=9), line("M-8 15H8M-8 20H8", "#ff7a2f", 2.4, cap="butt"), head(SKIN[1]), crop("#3b2219"),
        arm("M-9 16Q-13 16-14 11", "#ffe27a", None, SKIN[1], 5), arm("M9 16Q14 22 9 26", "#ffe27a", (8, 26), SKIN[1], 5),
        solid(disc(6, 23, 4.500) + disc(6, 30, 5) + disc(2.5, 19.5, 1.8) + disc(9.5, 19.5, 1.8), "#c98a5b"), mark(disc(4.6, 22.6, .8) + disc(7.6, 22.6, .8) + disc(6, 24.6, 1), INK))
    trunk = outlined(limb("M78 66V59H87V66", "#8a4a22", 2.6), solid(bar(72, 66, 21, 26, 3), "#2f9fe0"), mark("M86 66H90Q93 66 93 69V89Q93 92 90 92H86z", INK, .18), line("M72 73.500H93M72 85H93", "#ffe08a", 2.6, cap="butt"), mark(bar(81, 71, 5, 5, 1), "#fff"))
    return [mum, dad, trunk, kid]


def suit(color, feet, hem=36, tie="#e8434f", wide=11.0, shoes="#1d2436"):
    """Jacket with lapels over a white shirt, and trousers of the same cloth."""
    return [body(color, dark(color, .2), feet, hem=hem, shoes=shoes, wide=wide), mark("M-5 9H5L0 26z", "#fff"), mark("M-1.800 11H1.800L2.200 21L0 25L-2.200 21z", tie),
            line("M-5 9.500L-7 15L0 26.500L7 15L5 9.500", light(color, .3), 1.5), line(f"M0 27V{hem - 1}", dark(color, .5), 1.2)]


@drawing
def band():
    cloth, yolk = "#4a5575", "#ffca2b"
    cello = [solid("M14 91.500C3 91.500 2.500 83 3 77C3.500 71 6.500 70 6.500 65.500C6.500 61 4 60 4.500 54C5 47 9 45 11 43V20Q11 15 14 15T17 20V43C19 45 23 47 23.500 54C24 60 21.500 61 21.500 65.500C21.500 70 24.500 71 25 77C25.500 83 25 91.500 14 91.500z", "#ee4054"),
             mark("M14 15Q17 15 17 20V43C19 45 23 47 23.500 54C24 60 21.500 61 21.500 65.500C21.500 70 24.500 71 25 77C25.500 83 25 91.500 14 91.500C22 80 14 70 17 60C19 52 14 48 14 15z", INK, .2),
             line("M7.500 53.500Q8 50 10.500 48M6 79Q6 74 8 72", "#ffb3bb", 2), line("M3.500 65.500H7M21 65.500H24.500M12.500 27H15.500", "#ffe08a", 2.6)]
    cellist = person(33, 61, suit(cloth, 61, tie=yolk), solid(disc(0, -5, 14.5, 12.5), "#1f1820"), head(SKIN[3]), solid("M-10-1C-9-9 9-9 10-1C12-12 5-14 0-14S-12-12-10-1z", "#1f1820"),
                     arm("M-11 18Q-17 23-17 16", cloth, (-17.500, 13), SKIN[3]), arm("M11 18Q15 27 14 34", cloth, (14, 37), SKIN[3]))
    singer = person(73, 63, suit(cloth, 63, tie=yolk), head(SKIN[1]), solid("M-10.500 2C-12-4-11-7-9-9H9C11-7 12-4 10.500 2L8.500-5H-8.500z", "#c4622d"), solid("M-9-8L-8-17Q0-19.500 8-17L9-8z", "#f4f7fb"), limb("M-13-7.500H13", "#f4f7fb", 3), line("M-8.500-10.500H8.500", yolk, 3, cap="butt"),
                    arm("M-11 18Q-15 27-13 34", cloth, (-13, 37), SKIN[1]), arm("M11 18Q18 22 14 27", cloth, (13, 28), SKIN[1]))
    guitar = [solid("M83 91.500C73 91.500 71.500 85 72 80.500C72.500 76 75 75 75 72C75 69 73.500 68 74 64.500C74.500 61 78 59.500 80 58.500V40Q80 36.500 83 36.500T86 40V58.500C88 59.500 91.500 61 92 64.500C92.500 68 91 69 91 72C91 75 93.500 76 94 80.500C94.500 85 93 91.500 83 91.500z", "#18a9c9"),
              mark("M83 36.500Q86 36.500 86 40V58.500C88 59.500 91.500 61 92 64.500C92.500 68 91 69 91 72C91 75 93.500 76 94 80.500C94.500 85 93 91.500 83 91.500C90 82 83 74 86 68C87 63 83 60 83 36.500z", INK, .2),
              line("M77 64.500Q77.500 62.500 79.500 62M75 82Q75 79 77 77.500", "#b9eef8", 1.8), line("M72.500 71.500H75.500M90.500 71.500H93.500M81.500 46H84.500", "#ffe08a", 2.4)]
    front = person(53, 52, suit(cloth, 52, hem=33, tie=yolk), head(SKIN[0]), solid("M-11 6C-14-8-8-14 0-14C8-14 14-8 11 6L9-3Q0-6-9-3z", "#e9b23c"),
                   arm("M11 17Q15 25 13 31", cloth, (12, 33), SKIN[0]), arm("M-11 17Q-15 25-13 31", cloth, (-12, 33), SKIN[0]))
    case = outlined(limb("M38 74V71H48V74", "#dfe7ef", 2.2), solid(bar(28, 74, 30, 14, 3.5), "#c77a35"), mark("M50 74H54.500Q58 74 58 77.500V84.500Q58 88 54.500 88H50z", INK, .18), line("M28 80.500H58", dark("#c77a35", .45), 1.5), mark(bar(33, 78.5, 4, 4.5, 1) + bar(49, 78.5, 4, 4.5, 1), "#ffe08a"))
    return [cellist, outlined(cello), singer, outlined(guitar), front, case]


# ---------------------------------------------------------------- private flyers

@drawing
def filmstar():
    coat, fur, hair = "#e3263f", "#fff1dc", "#2a1a1f"
    skin = SKIN[3]
    star = person(
        40, 66,
        solid("M-10-4C-19-3-20 8-15 13C-19 18-12 23-7 19L8 19C14 22 19 16 15 11C20 5 18-5 9-6z", hair),
        solid("M-7 57L-8 66H-1.500L-2 57zM2 57L2.500 66H9L7 57z", INK),
        solid("M-9 12H9Q12 14 12 20L10 34L19 59Q0 65-19 59L-10 34L-12 20Q-12 14-9 12z", coat),
        mark("M9 12Q12 14 12 20L10 34L19 59Q12 62 5 62.500Q9 45 4 34z", INK, .2),
        line("M0 20V62", dark(coat, .35), 1.4), mark("M-10.500 32H10.500V36.500H-10.500z", dark(coat, .5)), mark(bar(-3, 31.5, 6, 5.5, 1), "#ffcf3f"),
        mark(disc(-4, 43, 1.2) + disc(-4.5, 51, 1.2), "#ffcf3f"),
        arm("M11 18Q17 28 16 36", coat, (17, 40), skin), limb("M12.500 35.500L19.500 36", fur, 5),
        arm("M-11 18Q-20 22-15 8", coat, (-13, 1.5), skin), limb("M-18.500 8L-11.500 7", fur, 4.6),
        solid("M-12 11Q-13 18-6 20Q0 27 6 20Q13 18 12 11Q8 8 5 11Q0 18-5 11Q-8 8-12 11z", fur),
        head(skin, smile=False), line("M-2.800 5.400Q0 8.200 2.800 5.400Q0 6-2.800 5.400z", "#d8213a", 1.8),
        solid("M-11 2C-15-9-8-15 1-14.500C11-15 15-7 11 2C10-4 6-7 1-8C-3-6-9-5-11 2z", hair),
        line("M-7-10Q-2-13 4-11", "#6b4450", 1.6),
        solid("M-10.500-3L-1-1.800Q0-2.500 1-1.800L10.500-3Q10 5 5.500 5Q1.500 5 .8 1H-.8Q-1.500 5-5.500 5Q-10 5-10.500-3z", "#fff"),
        mark("M-8.500-1L-2.200-.4Q-2.500 3.400-5.500 3.400Q-8.300 3.400-8.500-1zM8.500-1L2.200-.4Q2.500 3.400 5.500 3.400Q8.300 3.400 8.500-1z", "#1b2140"),
        line("M-7.200 .6L-5.500 2.300M3.600 .6L5.300 2.300", "#8fb7ff", 1.1), mark(disc(-10.5, 6.5, 1.5) + disc(10.5, 6.5, 1.5), "#ffcf3f"))
    dog = outlined(
        solid("M66 92V80Q66 73 74 74L80 72Q88 73 87 82V92H81V86H73V92z", "#fff"),
        solid("M86 78Q94 74 92 67Q87 67 85 74z", "#fff"), solid(disc(69, 70, 7.5), "#fff"), solid(disc(64, 73, 3.6), "#fff"),
        solid("M69 63Q72 57 76 61Q78 69 74 73Q70 69 69 63z", "#d8c3ae"), mark("M80 72Q88 73 87 82V92H81V86Q83 78 80 72z", INK, .14),
        mark(disc(61.4, 72, 1.5) + disc(67, 68.5, 1.2), INK), line("M67 77Q71 79.500 75 77", coat, 2.4))
    return [star, stroke("M57 67Q62 82 71 78", INK, 1.6), dog]


@drawing
def executive():
    cloth, hide, silver = "#53618a", "#d98a3d", "#dbe3ec"
    skin = SKIN[1]
    man = person(
        40, 66, suit(cloth, 66, hem=38, wide=12.5), mark("M0 27H6V29H0M6 20H10.500V22.500H6z", "#fff"), mark(disc(2.5, 30.5, 1.1) + disc(2.5, 34.5, 1.1), "#ffe08a"),
        head(skin), solid("M-10.500 2C-13-8-8-14 0-14.500C8-14 13-8 10.500 2L8.800-5Q3-5.500-2-9Q-5-5-8.800-5z", silver), line("M-6-10Q0-13 6-10.500", "#fff", 1.4),
        line("M-7 .8A3.300 3.300 0 1 0-.7 .8A3.300 3.300 0 1 0-7 .8M.7 .8A3.300 3.300 0 1 0 7 .8A3.300 3.300 0 1 0 .7 .8M-7 .5L-9.500 0M7 .5L9.500 0", "#2b3547", 1.2), line("M-6-4.500L-2.500-4.800M6-4.500L2.500-4.800", "#aab6c6", 1.5),
        arm("M12 19Q17 29 17.500 39", cloth, None, skin, 6.8), line("M17.500 40.500V42", "#fff", 6.5, cap="butt"), solid(disc(17.5, 45, 3.6), skin),
        solid("M-16.500-6L-11.500-7L-9.500 7L-14 8z", "#eef3f8"), arm("M-12 19Q-22 24-17 12", cloth, (-14.500, 5), skin, 6.8), line("M-18.500 11.500L-14.500 9.500", "#fff", 2.2), scale=1.04)
    case = [limb("M53 70V65Q53 63 55 63H65Q67 63 67 65V70", dark(hide, .45), 3), solid(bar(42, 69, 48, 23, 4), hide), mark("M78 69H86Q90 69 90 73V88Q90 92 86 92H78z", INK, .2), mark("M42 73Q42 69 46 69H86Q90 69 90 73V79Q66 84 42 79z", light(hide, .22)),
            line("M42 79Q66 84 90 79", dark(hide, .5), 1.6), mark(bar(50, 77, 6, 7, 1.2) + bar(76, 77, 6, 7, 1.2), "#ffe08a"), line("M45.500 73.500V72.500H56", "#fff", 1.4, .7)]
    return [man, outlined(case, x=2)]


@drawing
def surgeon():
    scrub, mask = "#1fbfae", "#d6f1fb"
    skin = SKIN[2]
    doctor = person(
        38, 64, body(scrub, dark(scrub, .1), 64, hem=39, shoes="#fff", wide=12), mark("M-5 9H5L0 17z", skin), line("M-5.500 9.500L0 18L5.500 9.500", light(scrub, .55), 1.7), line("M-7 37.500H7", dark(scrub, .4), 1.2),
        mark(bar(-9.5, 24, 7, 7.5, 1), dark(scrub, .22)), line("M-7.500 25V21.500", "#fff", 1.6),
        line("M-6.500 10.500Q-8 22 1 23Q8 22 6.500 10.500", "#2b3547", 1.8), line("M1 23V28", "#2b3547", 1.8), mark(disc(1, 30, 2.8), "#dfe7ef"), mark(disc(1, 30, 1.4), "#8797ab"),
        head(skin, smile=False), line("M-5.800-2.600Q-3.700-4-1.800-3M5.800-2.600Q3.700-4 1.800-3", "#2a1a1f", 1.2), solid("M-9.500 3Q0 .8 9.500 3L8 8.500Q4 12 0 12Q-4 12-8 8.500z", mask), line("M-6.500 6H6.500M-5.500 8.700H5.500", "#8cc7dc", 1),
        solid("M-10.800-2.500C-13-12-7-16 0-16C7-16 13-12 10.800-2.500Q0-6.500-10.800-2.500z", "#ff6f91"), mark("M4-15.500C9-14 12-10 10.800-2.500L7-3.500Q8-11 4-15.500z", INK, .16), line("M-7-7V-7M-2-11V-11M3-7.500V-7.500M-6-12V-12M7-11V-11", "#fff", 2.2),
        arm("M12 18Q18 27 20 36", scrub, None, skin), limb("M19 33L21 41", skin, 5), solid(disc(21.5, 43, 3.5), skin),
        arm("M-12 18Q-20 27-14 29", scrub, None, skin), limb("M-15 28L-6 25", skin, 5), line("M-11.500 28.500L-10.500 24.500", "#2b3547", 2.4, cap="butt"), solid(disc(-5, 24.8, 3.3), skin), scale=1.04)
    box = [limb("M54 71L56 62H66L68 71", "#7c8ca1", 3), solid(bar(41, 70, 48, 22, 3), "#f7fafd"), mark("M77 78H89V89Q89 92 86 92H77z", INK, .15), solid(bar(39, 68, 52, 10, 3), "#e8344a"), mark("M79 68H88Q91 68 91 71V75Q91 78 88 78H79z", INK, .2), line("M43 71.500H56", "#ff9aa6", 1.8),
           mark("M65 90.500C58 86.500 57 81 61 80C63 79.700 64.500 81 65 82.500C65.500 81 67 79.700 69 80C73 81 72 86.500 65 90.500z", "#e8344a"), line("M46 82V87M43.800 83.200L48.200 85.800M48.200 83.200L43.800 85.800M83 82V87M80.800 83.200L85.200 85.800M85.200 83.200L80.800 85.800", "#36a3dc", 1.4)]
    return [doctor, outlined(box, x=1)]


@drawing
def chef():
    linen, canvas, red = "#f8fafc", "#a9582c", "#ee4054"
    skin = SKIN[0]
    cook = person(
        36, 60, solid(disc(9, 7, 5), "#7a3420"), body(linen, "#46506e", 60, hem=35, shoes="#1d2436", wide=12), solid("M-11 33H11L12 50Q0 53-12 50z", "#3f63c9"), mark("M4 33H11L12 50Q8 51.500 4 51.700z", INK, .18), line("M-11 34H11", "#2c479b", 2.6, cap="butt"),
        line("M5 13V31", "#c5d0dc", 1.3), mark("".join(disc(x, y, 1.3) for x in (-4, 2) for y in (19, 24, 29)), "#46506e"),
        head(skin), mark(disc(-6.5, 4.2, 1.7) + disc(6.5, 4.2, 1.7), red, .35), solid("M-10.500 3C-12-4-10-8-8-9H8C10-8 12-4 10.500 3L8.500-4Q2-3-2-7Q-5-3-8.500-4z", "#7a3420"),
        solid("M-9.500-6V-15C-17-16-17-27-8-26C-6-33 6-33 8-26C17-27 17-16 9.500-15V-6Q0-9-9.500-6z", linen), mark("M4-30.500Q7-29 8-26C17-27 17-16 9.500-15V-6L4-7.300Q7-19 4-30.500z", INK, .13), line("M-9-10.500Q0-13.500 9-10.500", "#c5d0dc", 1.4), line("M-4-16V-22M2-17V-23", "#c5d0dc", 1.6),
        solid("M-8 9.500Q0 15 8 9.500L7 14Q3 16.500 1.500 16L4 22L0 20L-4 22L-1.500 16Q-3 16.500-7 14z", red),
        arm("M-12 18Q-21 27-13 32", linen, (-11, 33), skin), scale=.97)
    steel = "#eaf1f7"
    roll = [solid("M53 40H89V89Q89 92 86 92H56Q53 92 53 89z", canvas), mark("M53 76H89V89Q89 92 86 92H56Q53 92 53 89z", dark(canvas, .22)), solid(bar(50, 33, 42, 10, 5), light(canvas, .3)),
            line("M55 38H87", canvas, 1.6), mark("M53 43H89V46H53z", INK, .2)]
    blades = [mark("M58 74V54Q59 49 65.500 47.500V74zM69 51H79V68H72.500V74H69zM82.500 74V56Q83 50 86.500 48V74z", steel),
              mark("M63 48.500L65.500 47.500V74H63zM76.500 51H79V68H76.500zM85 49L86.500 48V74H85z", "#a9bccd"), mark(disc(76, 54, 1.1), canvas),
              line("M61.800 75V86", "#1d2436", 4.6), line("M71 75V86", red, 4.2), line("M84.500 75V86", "#2b3547", 3.6), line("M61.800 78V78M61.800 84V84M71 78V78M71 84V84M84.500 78V78M84.500 84V84", "#fff", 1.4),
              line("M53 72H89", "#ffe08a", 2.8, cap="butt")]
    hold = outlined(limb("M47 50Q53 52 53 44", dark(linen, .4), 7.6), line("M47 50Q53 52 53 44", linen, 6.2), solid(disc(53, 40, 3.6), skin))
    return [cook, outlined(roll, blades), hold]


if __name__ == "__main__":
    for order in sys.argv[1:] or DRAWINGS:
        save(order)
