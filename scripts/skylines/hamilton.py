import math

from .common import *

# Seen as in the best known photographs, from the brow of the Escarpment looking north: McMaster in the west, downtown between the dark
# Olympia flats and Landmark Place, then the harbour with the mills and the Skyway in the east. The level ridge behind is the same
# Escarpment going on round the head of the bay.


def escarpment(a, b, arch, hall):
    """The Niagara Escarpment from a to b: a level, wooded brow with a band of bare rock under it and a thin row of lights along the top.
    Its lights are left out behind the arch of the bridge, and its rock behind the roofs of the hall: each is (from, to)."""
    top = lambda x: 128 + 4 * math.sin(x / 130)
    n = round((b - a - 166) / 34)
    xs = [a + 90 + i * (b - a - 166) / n for i in range(n + 1)]
    brow = "".join(f"Q{x + 17:.1f} {top(x) + 5 + int(x) * 7 % 5:.1f} {y:.1f} {top(y):.1f} " for x, y in zip(xs, xs[1:]))
    out = poly(FAR, *trace(f"M{a} 0 C{a + 30} 30 {a + 50} 56 {a + 62} 70 L{a + 70} 104 L{a + 80} 110 L{a + 90} {top(a + 90):.1f} {brow}"
                           f"L{b - 66} 106 L{b - 58} 100 L{b - 50} 70 C{b - 34} 50 {b - 16} 26 {b} 0Z", 4))
    rock = [(x, top(x) - 14 - i % 2 * 7, 30 + i * 13 % 34) for i, x in enumerate(range(a + 110, b - 130, 62)) if not hall[0] < x + 30 < hall[1]]
    return out + by_day(strips(MID, 2.4, rock)) + lamps([(x, top(x) - 3) for x in range(a + 116, b - 90, 46) if x * 7 % 5 and not arch[0] < x < arch[1]], 3, WINDOW)


def skyway(mid, half, k=1):
    """Burlington Bay Skyway: a very long, gentle ramp on many piers, and over the canal one steel truss that is deepest at the two main
    piers and rises through the deck as a small arch."""
    pier, end, rise = 68 * k, 136 * k, 92 * k
    deck = lambda x: 12 + (108 - 12) * math.cos(min(1, abs(x - mid) / half) * math.pi / 2) ** 1.3
    upper = lambda x: deck(x) + max(0, 50 * k * (1 - ((x - mid) / rise) ** 2))
    foot = deck(mid + pier) - 40

    def lower(x):
        d = abs(x - mid)
        if d <= pier:
            return foot + (deck(mid) + 28 - foot) * (1 - (d / pier) ** 2)
        return foot + (deck(mid + end) - 7 - foot) * (d - pier) / (end - pier)

    xs = [mid - end + i * end / 12 for i in range(25)]
    web = "".join(f"M{a:.1f} {lower(a):.1f} L{a:.1f} {upper(a):.1f} L{b:.1f} {lower(b):.1f} " for side in (xs[:13], xs[:11:-1]) for a, b in zip(side, side[1:]))
    hangers = "".join(f"M{x:.1f} {deck(x):.1f} L{x:.1f} {lower(x):.1f} " for x in xs[7:18] if lower(x) > deck(x) + 4)
    road = [mid - half + i * half / 27 for i in range(55)]
    out = stroke(NEAR, 4.5, points([(x, upper(x)) for x in xs], False) + points([(x, lower(x)) for x in xs], False))
    out += stroke(NEAR, 2, web + hangers) + stroke(NEAR, 7, points([(x, deck(x)) for x in road], False))
    out += "".join(poly(NEAR, (x - 11, 0), (x - 8, foot), (x - 14, foot), (x - 14, foot + 7), (x + 14, foot + 7), (x + 14, foot), (x + 8, foot), (x + 11, 0)) for x in (mid - pier, mid + pier))
    out += boxes(NEAR, *((x - 2.5, 5, deck(x)) for x in range(int(mid - half) + 44, int(mid + half) - 30, 30) if abs(x - mid) > end - 8))
    # The road shows pale along the top of the deck, and its lamps stand on it.
    out += by_day(stroke(MID, 2, points([(x, deck(x) + 2.5) for x in road[2:-2]], False)))
    return out + lamps([(x, deck(x) + 9) for x in road[3:-2:3]], 3.4)


def steelworks(x):
    """The bayfront mills: a saw-tooth shed, a blast furnace with its skip bridge and domed stoves, thin stacks of unequal height, one flare as a lamp."""
    teeth = [p for i in range(6) for p in ((x + 8 + i * 20, 76), (x + 8 + i * 20, 92), (x + 28 + i * 20, 76))]
    shed = poly(NEAR, (x, 0), (x, 62), (x + 8, 76), *teeth, (x + 136, 60), (x + 136, 0))
    a, h = x + 178, 164
    furnace = (tower(NEAR, a, (20, 0), (18, h * .42), (12, h * .6), (12, h * .76), (5, h * .87), (5, h))
               + stroke(NEAR, 4.5, f"M{a} {h - 3} L{a + 26} {h - 3} L{a + 36} {h * .5} L{a + 36} 0 M{a - 11} {h * .84} L{a - 50} 44") + box(NEAR, a - 17, 34, h * .64, h * .6))
    stoves = "".join(poly(NEAR, *trace(f"M{s - 8.5} 0 L{s - 8.5} 98 Q{s} 116 {s + 8.5} 98 L{s + 8.5} 0Z", 4)) for s in (x + 226, x + 246, x + 266))
    tall = ((20, 204), (58, 178), (98, 190), (290, 170))
    stacks = "".join(tower(NEAR, x + s, (6.5, 0), (4.2, t)) for s, t in tall) + tower(NEAR, x + 122, (3, 0), (2.2, 150))
    bands = boxes(LIGHT, *((x + s - 4.5, 9, t - 9, t - 16) for s, t in tall))
    steam = "".join(f(circle(color, x + 28 + i * 17, 214 + i * 7, 9 + i * 3.4)) for i in range(4) for f, color in ((by_day, FAR), (by_night, MID)))  # lighter than the sky
    day = by_day(stroke(MID, 2, "".join(f"M{x + 9 + i * 20} 78 L{x + 9 + i * 20} 91 " for i in range(6)) + f"M{a - 15} {h * .5} L{a + 15} {h * .5} "
                        + "".join(f"M{s - 8.5} 96 L{s + 8.5} 96 " for s in (x + 226, x + 246, x + 266))) + poly(MID, (x, 0), (x, 62), (x + 8, 76), (x + 8, 0)))
    flare = lamps([(x + 122, 156)], 6)  # the flame on the thin stack, as one lamp
    work = lamps([(x + 20 + i * 24, 68) for i in range(5)] + [(a, h + 4), (a + 36, 86), (x + 256, 122)], 3.4) + lamps([(a - 14, 108), (a + 14, 108), (x + 290, 178)], 3.4, WINDOW)
    return steam + stacks + bands + shed + furnace + stoves + box(NEAR, x + 130, 172, 44) + windows(x + 14, 50, 8, 1, 14, 0, 7, 8, .6, .5) + day + flare + work


def landmark_place(x):
    """Landmark Place: 127 m of 1970s concrete flats on a low, heavy podium, a plain ribbed shaft with a separate band at the top."""
    shaft = rect(x - 36, 72, 286)
    ribs = "".join(f"M{x - 36 + 72 * .3 + i * 9 + 5} 40 L{x - 36 + 72 * .3 + i * 9 + 5} 250 " for i in range(6))
    top = boxes(NEAR, (x - 24, 48, 296, 286), (x - 2, 4, 318, 296)) + box(MID, x - 36, 72 * .3, 286, 258)
    return (facade(NEAR, shaft, floor=0) + by_day(stroke(MID, 2, ribs) + box(MID, x - 36, 72, 258, 254)) + top
            + box(NEAR, x - 50, 100, 30) + glow(shaft, .55, .38, base=46, top=252, floor=13)
            + lit([(x, 34, 278), (x, 34, 268)], share=.35, warm=.1) + beacon(x, 320))


def university_hall(x):
    """McMaster's University Hall (1930): long gabled stone wings beside a square gate tower with a walk-through arch, a tall bay window,
    battlements and oversized corner finials. Its top is flat: no spire and no clock. It is drawn at 250 wide and 220 high, and hamilton() makes it smaller."""
    t = x + 144
    tops = (x + 30, x + 82, t + 70)
    wings = poly(NEAR, (x, 0), (x, 72), (x + 12, 104), (x + 114, 104), (x + 114, 0)) + poly(NEAR, (t + 30, 0), (t + 30, 96), (t + 98, 96), (t + 108, 68), (t + 108, 0))
    gables = "".join(poly(NEAR, (a - 17, 60), (a - 17, 92), (a, 120), (a + 17, 92), (a + 17, 60)) + box(NEAR, a - 1.5, 3, 128, 114) for a in tops)
    chimneys = box(NEAR, x + 53, 7, 126)
    body = facade(NEAR, rect(t - 36, 72, 178), floor=0, sun=.2)
    battlements = boxes(NEAR, *((t - 30 + i * 13.5, 7.5, 188, 176) for i in range(5)))
    finials = "".join(tower(NEAR, t + s * 38, (8, 0), (8, 184), (10, 186), (10, 190), (5.5, 193), (0, 220)) for s in (-1, 1))
    arch = poly(FAR, *trace(f"M{t - 13} 0 L{t - 13} 28 Q{t - 12} 46 {t} 54 Q{t + 12} 46 {t + 13} 28 L{t + 13} 0Z", 4))
    stone = by_day(stroke(MID, 2, f"M{x + 12} 97 L{x + 110} 97 M{t + 40} 89 L{t + 98} 89 M{t - 22} 168 L{t + 28} 168 M{t - 22} 62 L{t + 28} 62 "
                          + "".join(f"M{a - 9} 97 L{a} 111 L{a + 9} 97 " for a in tops)))
    bay = windows(t - 13, 156, 3, 5, 10.5, 17, 5.5, 12, .6, .12)
    rooms = "".join(windows(a - 7, 86, 2, 3, 9, 19, 5, 11, .5, .12) for a in tops)
    return wings + gables + chimneys + body + battlements + finials + arch + stone + bay + rooms


def olympia(x):
    """The Olympia flats at the foot of the Escarpment: 33 dark floors with cut corners, a heavy parapet, a plant room and a mast with dishes."""
    body = mirror(x, (31, 0), (34, 4), (34, 222), (36, 224), (36, 236), (24, 236), (24, 248), (10, 248), (10, 254))
    mast = box(NEAR, x - 1.5, 3, 284, 254) + box(NEAR, x - 5, 10, 270, 262)
    edges = by_day(stroke(MID, 2, f"M{x + 26} 8 L{x + 26} 220 M{x - 32} 230 L{x + 32} 230"))
    return facade(NEAR, body, floor=11, top=222, base=10) + mast + edges + glow(rect(x - 34, 68, 222), .5, .35, gap=9, floor=11, base=30)


def downtown(x):
    """Downtown between Olympia and Landmark Place (at x) as one quiet mass in the far blue: a slab of flats, low blocks, and the cluster of
    the Stelco Tower with its two neighbours. At night it takes the middle blue, so that its outline carries the few lit windows."""
    slab, stelco = rect(x - 288, 42, 172), rect(x - 122, 46, 224)
    rest = [rect(x - 246, 126, 116), rect(x - 200, 30, 160), rect(x - 164, 34, 174), rect(x - 78, 30, 128),
            mirror(x - 56, (20, 0), (20, 108), (12, 108), (12, 140))]
    blocks = [slab, stelco] + rest
    return (by_day("".join(poly(FAR, *b) for b in blocks)) + by_night("".join(poly(MID, *b) for b in blocks))
            + glow(slab, .3, .25, gap=10, base=60, floor=14, day=MID) + glow(stelco, .25, .1, gap=10, base=60, floor=14, day=MID)
            + glow(rest[0], .1, .25, gap=10, base=60, floor=14, top=100) + "".join(glow(b, .16, .25, gap=10, base=60, floor=14) for b in rest[1:]))


def hamilton():
    return (escarpment(176, 1404, (1104, 1372), (280, 480)) + downtown(800)
            + skyway(1238, 190, .9) + steelworks(832) + scaled(university_hall(190), 442, .62) + olympia(478) + landmark_place(800)
            + trees(NEAR, 226, 300, 40, 2) + land(10)
            + water(1110, 1480, 4, [(1178, 50), (1238, 80), (1300, 50)]))
