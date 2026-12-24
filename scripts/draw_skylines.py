"""Draw the six city skylines that drift past behind the train on the homepage's first screen.

Usage: python3 scripts/draw_skylines.py
Writes public/art/skylines/<city>.svg.

Each picture is 1600 x 480 with a transparent background: the ground line at 420, and a solid bank below it. Inside this file heights are
measured UP from the ground, so (x, 0) is on the ground and (x, 380) is the top of the tallest tower. Every skyline
starts and ends with low land exactly EDGE units high, so the pictures join in any order without a step.
Heights keep the real proportions among the towers of one city; small landmarks (bridges, gates, trees, statues) are
drawn larger than life, or the train would hide them.
"""
import math
import re
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "public/art/skylines"
WIDTH, HEIGHT, EDGE = 1600, 420, 40
BANK = 60  # Solid land under the ground line. It lifts the low buildings above the train.
FAR, MID, NEAR, LIGHT = "#2a6fdb", "#0c4cb0", "#0a3d8f", "#c3d6f3"


# ---------------------------------------------------------------- helpers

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
    return shape(color, points(pairs))


def mirror(cx, *right):
    """A symmetric outline from the ground up: `right` lists (half width, height)."""
    return [(cx + w, h) for w, h in right] + [(cx - w, h) for w, h in reversed(right)]


def tower(color, cx, *right):
    return poly(color, *mirror(cx, *right))


def box(color, x, w, h, base=0):
    return f'<path fill="{color}" d="M{num(x)} {num(HEIGHT - h)}h{num(w)}v{num(h - base)}h{num(-w)}z"/>'


def boxes(color, *specs):
    return "".join(box(color, *spec) for spec in specs)


def windows(x, h, cols, rows, dx=9, dy=11, w=4, tall=5):
    """A small group of lit windows; (x, h) is the top left one."""
    cells = "".join(f"M{num(x + c * dx)} {num(HEIGHT - h + r * dy)}h{w}v{tall}h-{w}z" for r in range(rows) for c in range(cols))
    return f'<path fill="{LIGHT}" d="{cells}"/>'


def lit(floors, gap=10, w=5, tall=5):
    """Someone is home: about half the windows of a tower. Each floor is (middle, half width, height of its window tops)."""
    cells = ""
    for i, (x, half, h) in enumerate(floors):
        n = max(1, int((half * 2 - 8 + gap - w) // gap))
        for c in range(n):
            if (i * 7 + c * 5 + i * c * 3) % 11 < 5:
                cells += f"M{num(x + (c - (n - 1) / 2) * gap - w / 2)} {num(HEIGHT - h)}h{w}v{tall}h-{w}z"
    return f'<path fill="{LIGHT}" d="{cells}"/>'


def circle(color, x, h, r):
    return f'<circle fill="{color}" cx="{num(x)}" cy="{num(HEIGHT - h)}" r="{num(r)}"/>'


def ring(color, width, x, h, r):
    return f'<circle fill="none" stroke="{color}" stroke-width="{num(width)}" cx="{num(x)}" cy="{num(HEIGHT - h)}" r="{num(r)}"/>'


def land(low=12, rise=150):
    """The strip in front: EDGE high at both ends, `low` in between."""
    a, b = rise, WIDTH - rise
    return shape(NEAR, f"M0 0 L0 {EDGE} C{a * .4} {EDGE} {a * .6} {low} {a} {low} L{b} {low} "
                       f"C{b + rise * .4} {low} {b + rise * .6} {EDGE} {WIDTH} {EDGE} L{WIDTH} 0Z")


def trees(color, x0, x1, h, seed=1):
    """A row of round leafy crowns between x0 and x1."""
    d, x, i = "", x0, seed
    while x < x1:
        r = 11 + (i * 7) % 6
        top = h * (.72 + .28 * math.sin(math.pi * (x - x0) / (x1 - x0))) + (i * 5) % 9 - 4
        d += circle(color, x, top - r, r) + box(color, x - r, r * 2, top - r)
        x, i = x + r * 1.45, i + 1
    return d


def firs(color, *trunks):
    """Conifers: (x, height)."""
    return "".join(poly(color, (x - h * .2, 0), (x - h * .09, h * .42), (x - h * .15, h * .42), (x, h), (x + h * .15, h * .42),
                        (x + h * .09, h * .42), (x + h * .2, 0)) for x, h in trunks)


def eaves(color, cx, low, high, half, ridge, lift=6):
    """A Chinese hipped roof with concave slopes and upturned corners."""
    tip = low + lift
    return shape(color, f"M{cx - half} {tip} Q{cx - ridge - (half - ridge) * .35} {low + (high - low) * .28} {cx - ridge} {high} "
                        f"L{cx + ridge} {high} Q{cx + ridge + (half - ridge) * .35} {low + (high - low) * .28} {cx + half} {tip} "
                        f"Q{cx + half * .85} {low} {cx + half * .7} {low} L{cx - half * .7} {low} Q{cx - half * .85} {low} {cx - half} {tip}Z")


# ---------------------------------------------------------------- Chengdu

def panda_tower(x):
    """339 Tianfu Panda Tower: 339 m, a funnel-shaped pod between 55% and 72% of the height, legs spread at the foot."""
    return (tower(NEAR, x, (26, 0), (11, 62), (8, 90), (7, 212), (11, 214), (23, 256), (24, 266), (18, 268), (18, 276), (8, 279),
                  (6, 296), (4, 298), (3.5, 326), (2, 328), (1.2, 380))
            + shape(MID, f"M{x - 13} 0 Q{x} 62 {x + 13} 0Z")
            + stroke(LIGHT, 3, f"M{x - 20} 261 L{x + 20} 261"))


def anshun_bridge(x):
    """A covered bridge on three arches with two round openings; double hall in the middle, a pavilion at each end."""
    deck = (f"M{x - 160} 0 L{x - 160} 50 L{x - 84} 50 L{x - 62} 60 L{x + 62} 60 L{x + 84} 50 L{x + 160} 50 L{x + 160} 0 "
            f"L{x + 146} 0 C{x + 130} 48 {x + 90} 48 {x + 74} 0 L{x + 50} 0 C{x + 30} 66 {x - 30} 66 {x - 50} 0 "
            f"L{x - 74} 0 C{x - 90} 48 {x - 130} 48 {x - 146} 0Z"
            + "".join(f"M{x + s * 63 - 7} 36 Q{x + s * 63 - 7} 45 {x + s * 63} 45 Q{x + s * 63 + 7} 45 {x + s * 63 + 7} 36 Q{x + s * 63 + 7} 27 {x + s * 63} 27 Q{x + s * 63 - 7} 27 {x + s * 63 - 7} 36Z" for s in (-1, 1)))
    halls = boxes(NEAR, (x - 146, 292, 64, 48), (x - 60, 120, 92, 58), (x - 48, 96, 112, 90))
    roofs = (eaves(NEAR, x, 80, 96, 84, 50, 6) + eaves(NEAR, x, 108, 136, 70, 40, 8)
             + "".join(eaves(NEAR, x + s * 108, 62, 74, 62, 40, 5) + box(NEAR, x + s * 108 - 17, 34, 88, 50)
                       + eaves(NEAR, x + s * 108, 82, 110, 36, 2, 7) + circle(NEAR, x + s * 108, 112, 3) for s in (-1, 1))
             + boxes(NEAR, (x - 41, 5, 143, 130), (x + 36, 5, 143, 130)))
    lights = windows(x - 45, 104, 9, 1, 10.4, 0, 6, 6) + windows(x - 138, 58, 7, 1, 10, 0, 5, 6) + windows(x + 73, 58, 7, 1, 10, 0, 5, 6)
    return shape(NEAR, deck) + halls + roofs + lights


def temple_gate(x):
    """A two-storey city gate in the old Sichuan style: a wall with three doors under two wide roofs."""
    doors = "".join(f"M{x + c - w} 0 L{x + c - w} {h} Q{x + c} {h + w * 1.5} {x + c + w} {h} L{x + c + w} 0Z"
                    for c, w, h in ((-46, 9, 22), (0, 12, 28), (46, 9, 22)))
    return (shape(NEAR, f"M{x - 82} 0 L{x - 78} 54 L{x + 78} 54 L{x + 82} 0Z" + doors)
            + box(NEAR, x - 60, 120, 80, 52) + eaves(NEAR, x, 78, 106, 104, 42, 11)
            + box(NEAR, x - 40, 80, 126, 90) + eaves(NEAR, x, 122, 164, 80, 30, 13)
            + boxes(NEAR, (x - 31, 6, 173, 150), (x + 25, 6, 173, 150)) + windows(x - 46, 70, 9, 1, 11, 0, 5, 7))


def global_center(x):
    """New Century Global Center: 500 m wide, 100 m high; the roof swoops from a central peak over two waves."""
    wall = (f"M{x - 150} 0 L{x - 168} 58 C{x - 120} 92 {x - 95} 92 {x - 70} 92 C{x - 40} 92 {x - 24} 112 {x} 130 "
            f"C{x + 24} 112 {x + 40} 92 {x + 70} 92 C{x + 95} 92 {x + 120} 92 {x + 168} 58 L{x + 150} 0Z")
    roof = (f"M{x - 200} 66 C{x - 168} 60 {x - 135} 104 {x - 88} 104 C{x - 48} 104 {x - 26} 122 {x} 146 "
            f"C{x + 26} 122 {x + 48} 104 {x + 88} 104 C{x + 135} 104 {x + 168} 60 {x + 200} 66 "
            f"C{x + 170} 46 {x + 135} 92 {x + 88} 92 C{x + 46} 92 {x + 24} 108 {x} 130 "
            f"C{x - 24} 108 {x - 46} 92 {x - 88} 92 C{x - 135} 92 {x - 170} 46 {x - 200} 66Z")
    return (shape(MID, wall) + poly(NEAR, (x, 0), (x, 124), (x - 52, 84), (x - 18, 0)) + poly(NEAR, (x, 0), (x, 124), (x + 52, 84), (x + 18, 0))
            + shape(NEAR, roof))


def chengdu():
    # Siguniang, the "four sisters": Yaomei, the steep one, and three lower peaks in a row
    ridge = points([(70, 0), (130, 50), (185, 88), (236, 104), (262, 96), (312, 134), (340, 124), (392, 156), (430, 142), (478, 178),
                    (506, 166), (544, 202), (566, 198), (594, 240), (606, 238), (630, 290), (640, 294), (654, 326), (666, 312), (674, 288), (690, 270),
                    (700, 238), (722, 214), (738, 210), (764, 246), (778, 238), (796, 202), (812, 198), (838, 232), (850, 224), (872, 188),
                    (888, 184), (912, 214), (930, 200), (956, 172), (1000, 178), (1050, 142), (1110, 154), (1180, 118), (1240, 128),
                    (1330, 90), (1420, 74), (1500, 44), (1540, 0)])
    snow = (points([(594, 240), (606, 238), (630, 290), (640, 294), (654, 326), (657, 290), (648, 262), (654, 236), (640, 250), (634, 226), (622, 244), (610, 218)])
            + points([(666, 312), (674, 288), (690, 270), (700, 238), (688, 246), (678, 232), (670, 262)])
            + points([(746, 222), (764, 246), (768, 226), (762, 208), (754, 218)]) + points([(822, 211), (838, 232), (842, 212), (836, 198), (829, 206)])
            + points([(898, 197), (912, 214), (915, 198), (909, 186), (903, 193)]))
    return (shape(FAR, ridge) + shape(LIGHT, snow)
            + boxes(MID, (318, 40, 118), (362, 30, 90), (446, 34, 132), (484, 44, 96), (842, 34, 108), (1040, 34, 140), (1078, 24, 92),
                    (1462, 30, 62), (92, 26, 58))
            + poly(MID, (884, 0), (890, 272), (942, 278), (946, 0)) + poly(MID, (962, 0), (964, 276), (1016, 270), (1022, 0))
            + windows(902, 250, 3, 4, 12, 13) + windows(980, 210, 3, 4, 12, 13)
            + temple_gate(208) + panda_tower(410) + anshun_bridge(676) + global_center(1266)
            + trees(NEAR, 40, 110, 46) + trees(NEAR, 1470, 1545, 48, 3) + land(8))


# ---------------------------------------------------------------- Singapore

def marina_bay_sands(x):
    """Three 55-storey towers, each curving in towards its waist, under the 340 m SkyPark that overhangs one side."""
    out = ""
    for cx in (92, 206, 320):
        a = x + cx
        out += shape(NEAR, f"M{a - 40} 0 C{a - 37} 90 {a - 36} 150 {a - 34} 214 L{a + 32} 214 C{a + 28} 150 {a + 28} 90 {a + 38} 0Z")
        out += stroke(MID, 3, f"M{a + 8} 210 C{a + 3} 140 {a + 2} 90 {a + 6} 30")
        out += lit([(a - 13, 22, h) for h in range(62, 206, 13)]) + lit([(a + 18, 12, h) for h in range(68, 206, 13)])
    out += shape(NEAR, f"M{x - 26} 239 C{x + 20} 220 {x + 60} 213 {x + 110} 213 L{x + 330} 213 C{x + 362} 214 {x + 374} 224 {x + 378} 240 "
                       f"C{x + 300} 233 {x + 60} 232 {x - 26} 239Z")
    out += boxes(NEAR, (x + 70, 34, 247, 230), (x + 300, 34, 251, 230), (x + 146, 90, 240, 230))
    out += stroke(LIGHT, 2.5, f"M{x + 4} 231 C{x + 60} 226 {x + 300} 226 {x + 366} 232")
    return out + shape(NEAR, f"M{x + 20} 0 L{x + 20} 26 Q{x + 200} 58 {x + 392} 26 L{x + 392} 0Z")


def flyer(x):
    """Singapore Flyer: a 150 m wheel, 165 m high, on two slim masts, with 28 capsules outside the rim."""
    r, hub = 97, 113
    turn = [(math.sin(math.tau * i / 28), math.cos(math.tau * i / 28)) for i in range(28)]
    spokes = "".join(f"M{x} {hub} L{x + s * r:.1f} {hub + c * r:.1f} " for s, c in turn[::2])
    return (stroke(MID, 1.2, spokes) + ring(NEAR, 5, x, hub, r) + "".join(circle(NEAR, x + s * (r + 5), hub + c * (r + 5), 4) for s, c in turn)
            + stroke(NEAR, 6, f"M{x - 14} {hub} L{x - 24} 0 M{x + 14} {hub} L{x + 24} 0") + stroke(NEAR, 2, f"M{x - 14} {hub} L{x - 74} 0 M{x + 14} {hub} L{x + 74} 0")
            + box(NEAR, x - 18, 36, hub + 5, hub - 5) + box(NEAR, x - 60, 120, 26))


def supertree(x, h, half):
    """A slim trunk that opens into a wide, almost flat crown of branches."""
    trunk = (f"M{x - half * .2} 0 C{x - half * .13} {h * .4} {x - half * .15} {h * .62} {x - half * .42} {h * .84} L{x - half} {h * .95} "
             f"Q{x} {h * 1.05} {x + half} {h * .95} L{x + half * .42} {h * .84} C{x + half * .15} {h * .62} {x + half * .13} {h * .4} {x + half * .2} 0Z")
    ribs = "".join(f"M{x + half * s * .2} {h * .73} L{x + half * s} {h * .945} " for s in (-.55, -.2, .2, .55))
    return shape(NEAR, trunk) + stroke(LIGHT, 1.4, ribs)


def esplanade(x, half, h):
    """One of the two durian shells: a low dome with rows of pointed sunshades."""
    dome = f"M{x - half} 0 C{x - half * 1.02} {h * .75} {x - half * .5} {h} {x} {h} C{x + half * .5} {h} {x + half * 1.02} {h * .75} {x + half} 0Z"
    spikes = ""
    for i in range(1, 12):
        t = math.pi * i / 12
        cx, ch = x - math.cos(t) * half * .97, math.sin(t) ** .8 * h * .98
        spikes += points([(cx - 6, ch - 3), (cx + math.cos(t) * -4, ch + 6), (cx + 6, ch - 3)])
    shades = "".join(points([(x + half * (c + (r % 2) * .13), h * (.3 + r * .19)), (x + half * (c + .06 + (r % 2) * .13), h * (.38 + r * .19)),
                             (x + half * (c + .12 + (r % 2) * .13), h * (.3 + r * .19))])
                     for r, cols in enumerate(((-.7, -.4, -.1, .2, .5), (-.65, -.35, -.05, .25), (-.35, -.05, .2))) for c in cols)
    return shape(NEAR, dome) + f'<path fill="{NEAR}" d="{flip(spikes)}"/>' + shape(LIGHT, shades)


def merlion(x):
    """Lion's head on a scaly fish body that rises from a wave, spouting to the left."""
    body = (f"M{x - 20} 30 C{x - 12} 46 {x - 18} 66 {x - 17} 92 L{x - 16} 96 C{x - 24} 94 {x - 31} 96 {x - 31} 103 L{x - 24} 108 L{x - 36} 111 C{x - 40} 115 {x - 39} 125 {x - 34} 127 L{x - 27} 127 "
            f"L{x - 24} 136 L{x - 20} 142 L{x - 12} 143 L{x - 10} 150 L{x - 3} 146 L{x + 4} 153 L{x + 9} 146 L{x + 18} 147 L{x + 19} 138 L{x + 28} 135 L{x + 25} 126 "
            f"L{x + 33} 119 L{x + 27} 111 L{x + 34} 102 L{x + 26} 96 L{x + 31} 86 L{x + 21} 80 C{x + 17} 64 {x + 18} 50 {x + 26} 40 C{x + 34} 34 {x + 40} 42 {x + 40} 58 "
            f"L{x + 48} 48 L{x + 60} 54 C{x + 56} 34 {x + 46} 22 {x + 34} 18 L{x + 38} 0 L{x - 38} 0 L{x - 34} 20 Q{x - 26} 32 {x - 20} 30Z")
    jet = f"M{x - 27} 109 C{x - 62} 118 {x - 88} 84 {x - 98} 12 L{x - 86} 12 C{x - 78} 74 {x - 60} 105 {x - 27} 104Z"
    mane = f"M{x - 3} 136 C{x + 5} 124 {x - 4} 114 {x + 3} 98 M{x + 9} 134 C{x + 16} 122 {x + 8} 112 {x + 14} 96"
    scales = "".join(f"M{x - 12 + c * 9 + (row % 2) * 4} {78 - row * 12} Q{x - 8 + c * 9 + (row % 2) * 4} {71 - row * 12} {x - 4 + c * 9 + (row % 2) * 4} {78 - row * 12} " for row in range(4) for c in range(3))
    return shape(LIGHT, jet) + shape(NEAR, body) + stroke(LIGHT, 1.8, mane + " " + scales) + circle(LIGHT, x - 18, 126, 2.2)


def singapore():
    cbd = (tower(MID, 1192, (22, 0), (22, 262), (18, 262), (18, 270))                                      # Marina Bay Financial Centre
           + shape(MID, "M1120 0 C1128 120 1130 190 1140 250 C1158 220 1164 120 1164 0Z")                   # The Sail
           + poly(MID, (1226, 0), (1226, 344), (1252, 352), (1252, 0)) + poly(MID, (1252, 0), (1252, 262), (1284, 296), (1284, 0))  # One Raffles Place
           + tower(MID, 1322, (26, 0), (26, 118), (24, 120), (24, 212), (21, 214), (21, 288), (17, 290), (17, 338), (11, 340), (11, 352))  # UOB Plaza
           + tower(MID, 1386, (27, 0), (27, 150), (23, 168), (23, 258), (17, 278), (17, 336), (13, 352))   # Republic Plaza
           + boxes(MID, (1476, 28, 128)))
    return (boxes(FAR, (120, 30, 78), (430, 40, 88), (752, 34, 120), (790, 26, 92), (1000, 36, 142), (1044, 30, 176), (1082, 34, 210),
                       (1206, 26, 300), (1350, 24, 236), (1440, 34, 158), (1496, 26, 84), (1408, 26, 256))
            + cbd + windows(1232, 330, 2, 4, 9, 13) + windows(1312, 280, 3, 3, 9, 13) + windows(1376, 246, 3, 3, 9, 13) + windows(1181, 240, 3, 3, 9, 13)
            + supertree(116, 96, 32) + supertree(276, 104, 36) + supertree(196, 150, 48)
            + stroke(NEAR, 3, "M116 58 Q196 66 276 60") + marina_bay_sands(346) + flyer(866)
            + esplanade(1040, 62, 80) + esplanade(1150, 54, 68) + merlion(1404)
            + trees(NEAR, 34, 100, 44) + trees(NEAR, 1462, 1556, 50, 2) + land(10))


# ---------------------------------------------------------------- Vancouver and Surrey

def lions_gate(a, b):
    """Suspension bridge: tall, slim towers, a deck high above the water, both side spans hung."""
    top, deck, mid = 212, 92, (a + b) / 2
    span, side = b - a, 92
    deck_at = lambda x: deck + 12 * (1 - ((x - mid) / (span / 2 + side)) ** 2)
    cable_at = lambda x: (deck_at(mid) + 8 + (top - deck - 20) * ((x - mid) / (span / 2)) ** 2 if a <= x <= b
                          else top - (top - deck_at(x)) * ((a - x) if x < a else (x - b)) / side)
    xs = [a - side + i * (span + 2 * side) / 60 for i in range(61)]
    out = stroke(NEAR, 3, points([(x, cable_at(x)) for x in sorted(xs + [a, b])], False))
    out += stroke(NEAR, 1.1, "".join(f"M{x:.1f} {deck_at(x):.1f} L{x:.1f} {cable_at(x):.1f} " for x in xs[1:-1:1] if cable_at(x) - deck_at(x) > 5))
    out += stroke(NEAR, 7, points([(x, deck_at(x)) for x in xs], False))
    for x in (a, b):
        out += poly(NEAR, (x - 11, 0), (x - 7, top), (x - 3, top), (x - 5, 0)) + poly(NEAR, (x + 5, 0), (x + 3, top), (x + 7, top), (x + 11, 0))
        out += boxes(NEAR, (x - 7, 14, top + 2, top - 6), (x - 8, 16, 158, 153), (x - 14, 28, 18)) + circle(NEAR, x - 5, top + 4, 2.5) + circle(NEAR, x + 5, top + 4, 2.5)
        out += stroke(NEAR, 2, f"M{x - 6} 206 L{x + 6} 158 M{x + 6} 206 L{x - 6} 158 M{x - 6} 153 L{x + 7} 104 M{x + 6} 153 L{x - 7} 104")
    piers = (a - side + 6, a - side / 2, b + side / 2, b + side - 6)
    return out + boxes(NEAR, *((x - 3, 6, deck_at(x)) for x in piers))


def canada_place(x):
    """Five white sails on a long pier shaped like a ship; the round hall and hotel at the landward end."""
    out = poly(NEAR, (x - 10, 0), (x - 18, 40), (x + 288, 40), (x + 276, 0)) + boxes(NEAR, (x + 4, 262, 54), (x + 14, 214, 62))
    for i in range(5):
        a, h = x + 48 + i * 40, 122 + (12 if i == 4 else 0)
        out += shape(LIGHT, f"M{a - 21} 62 C{a - 8} 72 {a - 3} 92 {a} {h} C{a + 3} 92 {a + 8} 72 {a + 21} 62Z") + box(LIGHT, a - .8, 1.6, h + 8, h - 6)
    return out + windows(x + 8, 32, 17, 1, 16, 0, 9, 4)


def harbour_centre(x):
    """Harbour Centre: a slab, a neck, the flying-saucer lookout and a mast."""
    return (poly(NEAR, (x - 33, 0), (x - 33, 204), (x + 33, 204), (x + 33, 0))
            + tower(NEAR, x, (15, 200), (13, 212), (26, 220), (34, 227), (34, 234), (28, 236), (28, 241), (20, 247), (8, 249), (3, 251), (3, 270), (1.4, 272), (1.4, 296))
            + stroke(LIGHT, 2.6, f"M{x - 29} 231 L{x + 29} 231") + windows(x - 24, 186, 5, 3, 11, 14, 5, 6))


def shangri_la(x):
    """Living Shangri-La: the tallest in the city, a slim glass blade with a sharp slanting top."""
    return poly(NEAR, (x - 24, 0), (x - 24, 306), (x - 14, 312), (x - 14, 324), (x + 20, 318), (x + 22, 200), (x + 26, 198), (x + 26, 0)) + windows(x - 16, 290, 3, 3, 11, 14, 5, 6)


def vancouver_house(x):
    """Vancouver House: a thin triangular foot that widens in small steps to a full square at the top."""
    steps, right = [], 0
    for i in range(33):
        h = 10 + i * 7
        right = -8 + 62 * (1 - (1 - min(1, i / 27)) ** 1.7)
        steps += [(x + right, h), (x + right, h + 7)]
    pixels = "".join(f"M{x - 32 + ((i * 5) % 4) * 6} {30 + i * 14.5} L{x - 14 + (i * 3 % 5) * 4 + i * 2.6:.1f} {30 + i * 14.5} " for i in range(14))
    return poly(NEAR, (x - 38, 0), (x - 42, 243), *reversed(steps), (x - 8, 0)) + stroke(FAR, 2, pixels) + lit([(x - 2 - (230 - h) * .14, 34 - (230 - h) * .13, h) for h in range(67, 232, 14)])


def skytrain(x0, x1):
    """The elevated SkyTrain guideway on single T-shaped columns, with a four-car train."""
    out = box(NEAR, x0, x1 - x0, 66, 58)
    n = int((x1 - x0) // 62)
    for i in range(n):
        x = x0 + 34 + i * 62
        out += poly(NEAR, (x - 5, 0), (x - 5, 46), (x - 14, 58), (x + 14, 58), (x + 5, 46), (x + 5, 0))
    train = ""
    for i in range(4):
        a = x0 + 86 + i * 50
        nose = 7 if i == 3 else 0
        train += shape(LIGHT, f"M{a} 68 L{a} 88 L{a + 48 - nose} 88 L{a + 48} {88 - nose} L{a + 48} 68Z") + box(NEAR, a + 5, 34, 84, 77)
    return out + train


def surrey(x):
    """Surrey City Centre: 3 Civic Plaza with its lower hotel wing, One Civic, and the curved prow of Central City."""
    civic = (poly(MID, (x + 176, 0), (x + 172, 98), (x + 180, 100), (x + 184, 258), (x + 194, 264), (x + 230, 254), (x + 232, 100), (x + 236, 0))
             + poly(MID, (x + 236, 0), (x + 236, 128), (x + 272, 120), (x + 272, 0)))
    central = shape(MID, f"M{x + 60} 0 L{x + 56} 140 C{x + 70} 164 {x + 104} 176 {x + 132} 168 L{x + 132} 0Z") + box(MID, x + 90, 26, 184, 160)
    others = boxes(MID, (x - 4, 40, 146), (x + 4, 24, 152), (x + 288, 38, 174), (x + 294, 26, 181), (x + 142, 26, 112))
    return (civic + central + others + windows(x + 194, 236, 3, 4, 11, 14, 5, 6) + stroke(LIGHT, 2, f"M{x + 68} 144 Q{x + 92} 160 {x + 124} 156 M{x + 68} 130 Q{x + 92} 146 {x + 124} 142")
            + windows(x + 298, 164, 3, 2))


def vancouver():
    ridge = points([(60, 0), (104, 44), (150, 96), (186, 110), (232, 152), (262, 146), (316, 184), (350, 176), (392, 206), (420, 200), (452, 204), (474, 238), (484, 258), (496, 230),
                    (510, 224), (524, 262), (534, 246), (552, 214), (600, 198), (650, 176), (700, 196), (752, 232), (800, 246), (846, 226),
                    (900, 190), (952, 176), (1000, 198), (1050, 184), (1100, 226), (1130, 246), (1158, 222), (1200, 196), (1260, 160),
                    (1330, 126), (1410, 92), (1490, 52), (1545, 0)])
    snow = (points([(463, 220), (474, 238), (484, 258), (496, 230), (490, 226), (483, 236), (476, 222)]) + points([(510, 224), (524, 262), (534, 246), (545, 226), (533, 230), (526, 240), (519, 226)])
            + points([(740, 224), (752, 232), (800, 246), (846, 226), (858, 218), (832, 218), (820, 226), (800, 214), (784, 226), (766, 214)])
            + points([(1106, 231), (1130, 246), (1150, 228), (1132, 232), (1122, 224)]))
    return (shape(FAR, ridge) + shape(LIGHT, snow) + firs(MID, *((500 + i * 17, 50 + (i * 23) % 26) for i in range(5)))
            + boxes(MID, (588, 40, 172), (634, 34, 132), (738, 40, 204), (784, 32, 150), (822, 40, 178), (944, 36, 196), (984, 30, 146), (1108, 40, 168))
            + poly(MID, (670, 0), (670, 214), (686, 230), (702, 214), (702, 0))
            + windows(748, 190, 3, 3) + windows(952, 182, 3, 3)
            + lions_gate(186, 412) + shangri_la(806) + canada_place(538) + harbour_centre(900) + vancouver_house(1052) + surrey(1172) + skytrain(1130, 1520)
            + firs(NEAR, (30, 58), (48, 72), (66, 64), (84, 82), (102, 60), (454, 70), (472, 86), (490, 64), (508, 76), (1524, 60), (1540, 70), (1556, 56)) + land(10, 120))


# ---------------------------------------------------------------- Hamilton

def university_hall(x):
    """McMaster's University Hall (1930): long gabled wings beside a square battlemented tower with corner pinnacles."""
    t = x + 206
    battlements = "".join(points([(t - 31 + i * 14, 176), (t - 31 + i * 14, 188), (t - 23 + i * 14, 188), (t - 23 + i * 14, 176)]) for i in range(5))
    pinnacles = "".join(tower(NEAR, t + s * 37, (7, 0), (7, 186), (5, 190), (0, 216)) for s in (-1, 1))
    arch = f"M{t - 13} 0 L{t - 13} 26 Q{t - 12} 42 {t} 48 Q{t + 12} 42 {t + 13} 26 L{t + 13} 0Z"
    main = shape(NEAR, f"M{t - 37} 0 L{t - 37} 178 L{t + 37} 178 L{t + 37} 0Z" + arch) + shape(NEAR, battlements) + pinnacles
    wing = poly(NEAR, (x, 0), (x, 72), (x + 14, 104), (x + 180, 104), (x + 180, 0)) + poly(NEAR, (t + 30, 0), (t + 30, 96), (t + 104, 96), (t + 114, 68), (t + 114, 0))
    gables = "".join(poly(NEAR, (a - 17, 60), (a - 17, 90), (a, 118), (a + 17, 90), (a + 17, 60)) + box(NEAR, a - 1.5, 3, 125, 112) for a in (x + 32, x + 88, x + 144, t + 74))
    chimneys = boxes(NEAR, (x + 57, 7, 124), (x + 113, 7, 124))
    bay = windows(t - 14, 162, 3, 2, 11, 16, 6, 11) + windows(t - 14, 112, 3, 3, 11, 16, 6, 11)
    return wing + gables + chimneys + main + bay + "".join(windows(a - 7, 84, 2, 3, 9, 18, 5, 10) for a in (x + 32, x + 88, x + 144, t + 74))


def landmark_place(x):
    """Landmark Place: 43 storeys, white balconied shaft with a darker crown, chamfered corners and a mast."""
    return (tower(NEAR, x, (35, 0), (35, 268), (30, 276), (20, 278), (20, 288), (8, 290), (8, 295), (1.5, 296), (1.5, 322))
            + stroke(FAR, 2, "".join(f"M{x - 28} {h} L{x - 10} {h} M{x + 10} {h} L{x + 28} {h} " for h in range(58, 232, 14)))
            + box(FAR, x - 35, 70, 240, 237) + lit([(x, 34, h) for h in range(67, 232, 14)]))


def skyway(x0, x1):
    """Burlington Bay Skyway: a long, shallow steel truss arch that rises through the deck, on two tall piers."""
    mid, pier, end = (x0 + x1) / 2, 104, 172
    deck_at = lambda x: 46 + 78 * math.cos(min(1, abs(x - mid) / ((x1 - x0) / 2)) * math.pi / 2) ** 1.2
    outer = lambda x: deck_at(x) + 66 * (1 - (abs(x - mid) / end) ** 2)
    foot = 84
    inner = lambda x: (foot + 86 * (1 - (abs(x - mid) / pier) ** 2) if abs(x - mid) <= pier
                       else foot + (deck_at(end + mid) - foot) * (abs(x - mid) - pier) / (end - pier))
    xs = [mid - end + i * end / 10 for i in range(21)]
    out = stroke(NEAR, 5, points([(x, outer(x)) for x in xs], False)) + stroke(NEAR, 4.5, points([(x, inner(x)) for x in xs], False))
    web = "".join(f"M{x:.1f} {inner(x):.1f} L{x:.1f} {outer(x):.1f} L{n:.1f} {inner(n):.1f} " for side in (xs[:11], xs[:9:-1]) for x, n in zip(side, side[1:]))
    out += stroke(NEAR, 2.2, web) + stroke(NEAR, 1.6, "".join(f"M{x:.1f} {deck_at(x):.1f} L{x:.1f} {inner(x):.1f} " for x in xs[5:16]))
    road = [x0 + i * (x1 - x0) / 40 for i in range(41)]
    out += stroke(NEAR, 8, points([(x, deck_at(x)) for x in road], False))
    out += "".join(poly(NEAR, (mid + p - 12, 0), (mid + p - 9, foot), (mid + p + 9, foot), (mid + p + 12, 0)) + box(NEAR, mid + p - 16, 32, foot + 1, foot - 8) for p in (-pier, pier))
    return out + boxes(NEAR, *((x - 3, 6, deck_at(x)) for x in range(int(x0) + 12, int(x1), 32) if abs(x - mid) > pier + 26))


def steelworks(x):
    """The bayfront mills: long sheds with roof monitors, two blast furnaces with stoves, and tall stacks."""
    shed = poly(NEAR, (x, 0), (x, 66), (x + 18, 78), (x + 112, 78), (x + 126, 60), (x + 126, 0)) + box(NEAR, x + 26, 74, 90)
    furnace = lambda a, h: (tower(NEAR, a, (19, 0), (17, h * .45), (12, h * .62), (12, h * .78), (5, h * .88), (5, h)) + stroke(NEAR, 4.5, f"M{a} {h - 3} L{a + 24} {h - 3} L{a + 34} {h * .5} L{a + 34} 0")
                            + stroke(NEAR, 4, f"M{a - 12} {h * .84} L{a - 46} 20"))
    stoves = "".join(shape(NEAR, f"M{a - 8} 0 L{a - 8} 96 Q{a} 112 {a + 8} 96 L{a + 8} 0Z") for a in (x + 204, x + 223, x + 242))
    stacks = "".join(tower(NEAR, x + a, (7, 0), (4.4, h)) + boxes(LIGHT, (x + a - 4.6, 9.2, h - 10, h - 17), (x + a - 4.8, 9.6, h - 26, h - 33)) for a, h in ((22, 206), (62, 226), (102, 196), (266, 176)))
    return stacks + shed + furnace(x + 166, 158) + stoves + box(NEAR, x + 120, 150, 40) + windows(x + 14, 48, 9, 1, 12, 0, 6, 8)


def hamilton():
    # the Niagara Escarpment: a long, level, wooded brow with a steep drop at each end, and the lower slope in front of it
    brow = "".join(f"Q{x + 17} {157 + x * 7 % 5} {x + 34} {151 + 5 * math.sin(x / 130):.1f} " for x in range(128, 1340, 34))
    scarp = f"M52 0 C70 34 92 60 104 72 L112 118 L122 124 L128 150 {brow}L1356 122 L1368 116 L1378 84 C1420 64 1480 44 1540 0Z"
    slope = "M300 0 C360 60 420 84 520 92 C600 96 660 84 710 62 C750 44 790 20 830 0Z"
    return (shape(FAR, scarp) + shape(MID, slope)
            + boxes(MID, (414, 34, 128), (454, 30, 176), (490, 26, 146), (632, 44, 236), (638, 32, 243), (682, 38, 178), (724, 34, 206), (764, 30, 134), (520, 24, 108))
            + windows(642, 220, 3, 4) + windows(732, 190, 2, 3) + windows(460, 160, 2, 3)
            + university_hall(92) + landmark_place(576) + skyway(756, 1218) + steelworks(1220)
            + trees(NEAR, 34, 100, 50) + trees(NEAR, 398, 460, 56, 4) + trees(NEAR, 1496, 1555, 46, 2) + land(10))


# ---------------------------------------------------------------- Toronto

def cn_tower(x):
    """553 m: a three-legged shaft that tapers in a curve, the main pod at 62%, the SkyPod at 81%, then the antenna."""
    k = 380 / 553.3
    pod = [(9.5, 330), (17, 334), (24, 338), (26, 343), (26, 347), (22, 349), (22, 357), (17, 360), (17, 364), (8, 369), (6.5, 372)]
    top = [(5.5, 440), (8.5, 444), (8.5, 452), (5, 456), (3.6, 460), (3.4, 500), (2.2, 503), (1.8, 530), (1, 532), (.9, 553)]
    shaft = [(33, 0), (25, 30), (20, 70), (16.5, 130), (13.5, 210), (11, 290)]
    grooves = stroke(MID, 2, f"M{x - 7} 30 L{x - 3.4} 222 M{x + 7} 30 L{x + 3.4} 222")
    return tower(NEAR, x, *((w if h < 300 else w * .82, h * k) for w, h in shaft + pod + top)) + grooves + stroke(LIGHT, 2.6, f"M{x - 18} {342 * k} L{x + 18} {342 * k}")


def rogers_centre(x):
    """The stadium's roof: overlapping arched panels above a wide, faceted drum."""
    return (poly(NEAR, (x - 92, 0), (x - 92, 40), (x - 80, 44), (x + 80, 44), (x + 92, 40), (x + 92, 0))
            + shape(NEAR, f"M{x - 84} 42 C{x - 66} 72 {x - 34} 90 {x + 4} 90 C{x + 42} 90 {x + 68} 70 {x + 84} 42Z")
            + stroke(FAR, 2.2, f"M{x - 58} 42 C{x - 44} 66 {x - 20} 80 {x + 10} 82 M{x - 28} 42 C{x - 18} 58 {x} 70 {x + 26} 74 M{x + 4} 42 C{x + 12} 52 {x + 24} 60 {x + 44} 63")
            + windows(x - 80, 31, 11, 1, 15, 0, 8, 5))


def royal_york(x):
    """Fairmont Royal York: a stepped chateau block under a tall, steep copper roof with corner turrets."""
    turrets = "".join(poly(NEAR, (a - 6, 100), (a - 6, 128), (a, 140), (a + 6, 128), (a + 6, 100)) for a in (x - 32, x + 32))
    dormers = stroke(MID, 2, f"M{x - 20} 138 L{x + 20} 138")
    return (tower(NEAR, x, (92, 0), (92, 70), (86, 78), (58, 78), (54, 92), (54, 100), (38, 104), (38, 126), (26, 128), (13, 164), (13, 170), (6, 173), (5, 180), (1.2, 184), (1.2, 198))
            + turrets + dormers + windows(x - 27, 118, 6, 3, 10, 12, 4, 6) + windows(x - 80, 62, 15, 1, 11, 0, 4, 6))


def princes_gates(x):
    """Princes' Gates: a triumphal arch crowned by the winged Victory, with nine columns on each side."""
    arch = f"M{x - 17} 0 L{x - 17} 50 C{x - 17} 74 {x + 17} 74 {x + 17} 50 L{x + 17} 0Z"
    out = shape(NEAR, f"M{x - 38} 0 L{x - 38} 82 L{x - 42} 82 L{x - 42} 89 L{x - 34} 89 L{x - 34} 104 L{x + 34} 104 L{x + 34} 89 L{x + 42} 89 L{x + 42} 82 L{x + 38} 82 L{x + 38} 0Z" + arch)
    out += boxes(NEAR, (x - 12, 24, 112, 100)) + shape(NEAR, f"M{x - 5} 110 L{x - 3} 128 C{x - 8} 134 {x - 16} 136 {x - 21} 148 C{x - 11} 148 {x - 5} 142 {x - 2} 137 L{x} 145 L{x + 2} 137 C{x + 5} 142 {x + 11} 148 {x + 21} 148 C{x + 16} 136 {x + 8} 134 {x + 3} 128 L{x + 5} 110Z")
    for s in (-1, 1):
        a = x + s * 92
        out += box(NEAR, a - 58, 116, 62, 52) + boxes(NEAR, *((a - 54 + i * 13, 6, 54) for i in range(9)))
        out += box(NEAR, x + s * 156 - 10, 20, 70)
    return out


def city_hall(x):
    """Toronto City Hall: two curved towers of unequal height around the council saucer."""
    return (shape(NEAR, f"M{x - 60} 0 L{x - 60} 146 C{x - 50} 147 {x - 40} 143 {x - 34} 136 L{x - 34} 0Z") + shape(NEAR, f"M{x + 60} 0 L{x + 60} 118 C{x + 50} 119 {x + 40} 115 {x + 34} 108 L{x + 34} 0Z")
            + shape(NEAR, f"M{x - 6} 0 L{x - 6} 30 C{x - 20} 32 {x - 28} 38 {x - 29} 44 C{x - 16} 56 {x + 16} 56 {x + 29} 44 C{x + 28} 38 {x + 20} 32 {x + 6} 30 L{x + 6} 0Z")
            + box(NEAR, x - 74, 148, 22) + windows(x - 54, 130, 2, 5, 9, 15, 4, 7) + windows(x + 41, 102, 2, 3, 9, 15, 4, 7))


def toronto():
    towers = (tower(MID, 826, (27, 0), (27, 226), (8, 226), (8, 232), (1.4, 232), (1.4, 268))                                  # First Canadian Place
              + poly(MID, (872, 0), (872, 168), (878, 168), (878, 178), (884, 178), (884, 188), (890, 188), (890, 198), (896, 198), (896, 208), (922, 208),
                     (922, 198), (928, 198), (928, 184), (934, 184), (934, 0))                                                  # Scotia Plaza
              + tower(MID, 1112, (24, 0), (24, 150), (21, 152), (21, 168), (17, 170), (17, 180), (12, 182), (12, 190), (7, 192), (7, 200), (3, 202), (3, 222))  # Brookfield Place
              + shape(MID, "M1150 0 L1150 128 C1150 162 1164 182 1188 190 C1184 150 1182 60 1182 0Z")                             # L Tower
              + boxes(MID, (300, 32, 112), (340, 28, 150), (376, 34, 128), (416, 28, 166), (450, 32, 142), (550, 32, 124), (672, 30, 148),
                      (1314, 34, 160), (1354, 28, 118), (1386, 32, 142), (1426, 28, 92)))
    td = boxes(NEAR, (716, 36, 172), (757, 32, 142))                                                                            # TD Centre
    return (boxes(FAR, (390, 40, 176), (590, 30, 158), (700, 30, 196), (770, 30, 186), (846, 34, 178), (944, 30, 132), (1050, 34, 146), (1214, 30, 172), (1290, 34, 190), (1368, 34, 156), (1442, 34, 76))
            + towers + windows(812, 212, 3, 3, 11, 12) + windows(898, 192, 3, 3, 10, 12) + windows(384, 114, 2, 3) + windows(1322, 146, 2, 3)
            + td + windows(724, 158, 3, 2)
            + princes_gates(236) + rogers_centre(506) + cn_tower(646) + royal_york(1000) + city_hall(1250)
            + trees(NEAR, 24, 62, 44) + trees(NEAR, 1344, 1556, 60, 5) + land(8, 90))


# ---------------------------------------------------------------- Mississauga

def absolute_tower(x, height, wide, half, slim):
    """An oval floor plate that turns 209 degrees from the ground to the top; `wide` is where its long side faces us."""
    width = lambda t: math.hypot(half * math.cos(math.radians(209) * (t - wide)), slim * math.sin(math.radians(209) * (t - wide)))
    right = [(width(i / 24), height * i / 24) for i in range(25)]
    dome = [(right[-1][0] * .9, height + 4), (right[-1][0] * .55, height + 8)]
    floors = "".join(f"M{x - width(t) + 5:.1f} {t * height:.1f} Q{x} {t * height - 4:.1f} {x + width(t) - 5:.1f} {t * height:.1f} " for t in (i / 20 for i in range(3, 20)))
    homes = lit([(x, width((i + .5) / 20), (i + .5) / 20 * height + 1) for i in range(3, 19)])
    return tower(NEAR, x, *right, *dome) + stroke(MID, 2.2, floors) + homes


def civic_centre(x):
    """City Hall: a very wide farmhouse gable, a square office block behind it and the open clock tower."""
    t = x + 22
    gable = poly(NEAR, (x - 146, 0), (x - 146, 62), (x, 116), (x + 146, 62), (x + 146, 0))
    office = poly(MID, (x - 104, 0), (x - 104, 166), (x - 84, 180), (x - 28, 180), (x - 8, 166), (x - 8, 0))
    drum = shape(MID, f"M{x + 82} 0 L{x + 82} 104 Q{x + 120} 116 {x + 158} 104 L{x + 158} 0Z")
    legs = boxes(NEAR, (t - 15, 5, 200), (t + 10, 5, 200)) + stroke(NEAR, 2.6, "".join(f"M{t - 13} {h} L{t + 13} {h + 24} M{t + 13} {h} L{t - 13} {h + 24} M{t - 13} {h} L{t + 13} {h} " for h in (96, 120, 144, 168)))
    head = poly(NEAR, (t - 17, 192), (t - 17, 232), (t, 254), (t + 17, 232), (t + 17, 192)) + circle(LIGHT, t, 213, 11) + stroke(NEAR, 2.2, f"M{t} 221 L{t} 213 L{t + 6} 210")
    return office + drum + legs + head + gable + box(LIGHT, x - 9, 18, 88, 66) + windows(x - 122, 42, 8, 1, 14, 0, 7, 8) + windows(x + 18, 42, 8, 1, 14, 0, 7, 8) + windows(x - 94, 158, 7, 2, 12, 14, 5, 6)


def lighthouse(x):
    """Port Credit: a white, tapering, eight-sided light with a red lantern beside the keeper's red roofs."""
    return (poly(NEAR, (x - 74, 0), (x - 74, 32), (x - 80, 32), (x - 62, 54), (x - 22, 54), (x - 8, 32), (x - 8, 0)) + box(NEAR, x - 50, 12, 64)
            + tower(LIGHT, x, (19, 0), (12, 118)) + tower(NEAR, x, (17, 118), (17, 124), (9.5, 124), (9.5, 142), (13, 142), (2, 156), (1.2, 158), (1.2, 166))
            + box(LIGHT, x - 5, 10, 139, 128) + boxes(NEAR, (x - 3.5, 7, 98, 86), (x - 3.5, 7, 62, 50)))


def m_city_wave(x, height, half, phase):
    """M City 1 and 2: the same floor plate slides to one side and back every seven floors."""
    n, sway = 8, 6.5
    left, right = [], []
    for i in range(n * 6 + 1):
        s = sway * math.sin(math.pi * i / 6 + phase)
        left.append((x - half + s, height * i / (n * 6)))
        right.append((x + half + s * .9, height * i / (n * 6)))
    homes = lit([(x + sway * math.sin(math.pi * h * n / height + phase), half, h) for h in range(60, height - 8, 14)])
    return poly(NEAR, *left, *reversed(right)) + homes


def m_city_three(x):
    """M3, 81 storeys and 260 m: a slab of stacked blocks that steps out to one side at the crown."""
    slab = poly(NEAR, (x - 27, 0), (x - 27, 268), (x - 31, 268), (x - 31, 306), (x - 35, 306), (x - 35, 352), (x + 28, 352), (x + 28, 0))
    return slab + box(NEAR, x - 22, 44, 358) + stroke(FAR, 2.2, "".join(f"M{x - 20 + (i % 2) * 8} {h} L{x + 16 + (i % 2) * 8} {h} " for i, h in enumerate(range(60, 342, 20)))) + lit([(x, 24, h) for h in range(72, 340, 20)])


def mississauga():
    return (boxes(FAR, (214, 34, 96), (252, 30, 128), (556, 34, 158), (900, 34, 140), (938, 30, 196), (1004, 34, 168), (1286, 36, 214), (1330, 30, 168), (1396, 40, 132), (1440, 34, 82), (470, 30, 118))
            + boxes(MID, (284, 32, 146), (322, 26, 104), (872, 34, 172), (877, 24, 180), (912, 32, 116), (958, 38, 212), (966, 22, 222), (1104, 26, 130),
                    (1260, 32, 156), (1302, 36, 190), (1308, 24, 198), (1346, 32, 134), (1386, 30, 104), (1426, 26, 76))
            + windows(292, 130, 3, 3) + windows(966, 194, 3, 3, 9, 13) + windows(1310, 174, 3, 3) + windows(878, 158, 3, 3)
            + lighthouse(152) + absolute_tower(396, 272, .45, 41, 27) + absolute_tower(498, 306, .82, 41, 28)
            + civic_centre(706) + m_city_three(1062) + m_city_wave(1156, 258, 25, 0) + m_city_wave(1236, 258, 25, math.pi)
            + trees(NEAR, 30, 84, 46) + trees(NEAR, 226, 340, 52, 4) + trees(NEAR, 1290, 1556, 58, 2) + land(10, 110))


CITIES = (chengdu, singapore, vancouver, hamilton, toronto, mississauga)


def main(out=OUT):
    out.mkdir(parents=True, exist_ok=True)
    for city in CITIES:
        (out / f"{city.__name__}.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {HEIGHT + BANK}">{city()}<path fill="{NEAR}" d="M0 {HEIGHT - 1}h{WIDTH}v{BANK + 1}H0z"/></svg>\n')


if __name__ == "__main__":
    main()
