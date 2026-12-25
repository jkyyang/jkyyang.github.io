from .common import *


def sail(c, w, h):
    """A Raffles City tower: the right side straight, the river side bowed like a filled sail, and a flat cap a little over half as wide."""
    a, b = c - w / 2, c + w / 2
    return trace(f"M{b} 0 L{b} {h - 6} Q{b} {h} {b - 6} {h} L{b - w * .56} {h} C{a + w * .2} {h * .88} {a - w * .06} {h * .66} {a - w * .06} {h * .42} Q{a - w * .05} {h * .14} {a} 0")


def screens(c, w, h, color, thick=2, every=6):
    """At night the sail's bowed side is a lit screen of louvres in five panels, one `every` so many units. One pale line runs up the
    glass, and the cap is lit."""
    rows = [(a + 2.5, y, (b - a) * .36 - 2.5) for y in range(62, int(h) - 8, every) if (y - 62) % 72 < 62 for a, b in spans(sail(c, w, h), y)[:1] if b - a > w * .7]
    line = f"M{c + w * .08} 62 L{c + w * .08} {h - 14}"
    cap = [(c + w * .06, h - 1.5, w * .34)]
    return by_night(strips(color, thick, rows) + stroke(color, 1.6, line) + strips(WINDOW, 3, cap)) + by_day(strips(LIGHT, 3, cap))


def raffles(x):
    """Raffles City as seen across the Jialing, at a slant: the two 355 m sails in front at the left, one half behind the other, then
    two of the 250 m sails with the Crystal lying on their roofs, and the free one at the right end. All bow to the river, and they
    stand shoulder to shoulder on a podium like a ship's bow."""
    back = [(x - 124, 50, 354), (x - 16, 50, 258)]  # middle, width, height
    front = [(x - 78, 66, 370), (x + 38, 64, 258), (x + 148, 62, 246)]
    tube = trace(f"M{x - 60} 256 L{x - 60} 286 L{x + 80} 286 Q{x + 95} 286 {x + 95} 271 Q{x + 95} 256 {x + 80} 256")
    glass = lambda c, w, h, **how: glow(rect(c + w * .08 + 3, w * .42 - 3, h - 16), margin=2, base=62, **how)
    out = "".join(facade(MID, sail(*t), sun=.36, floor=24) for t in back) + "".join(glass(*t, share=.2, warm=.1) + screens(*t, LIGHT, 1.6, 12) for t in back)
    out += poly(MID, *tube) + by_day(stroke(LIGHT, 2.5, f"M{x - 20} 280 L{x + 72} 280")) + lights([[(x - 14 + i * 9, 275, 5) for i in range(10)]], 7, .96, .05)
    out += ring(LIGHT, 2.5, x + 84, 271, 8.5)  # The open end of the tube
    out += "".join(facade(NEAR, sail(*t), sun=.36) for t in front) + poly(NEAR, (x - 190, 0), (x - 212, 46), (x + 226, 46), (x + 226, 0))
    out += "".join(glass(*t, share=.45, warm=.1) + screens(*t, LIGHT) for t in front)
    return out + lights([[(x - 180 + i * 13, 34, 8) for i in range(30)]], 6, .8, .5, MID) + beacon(x - 62, 372) + beacon(x - 112, 356)


def qiansimen(x, a, b):
    """Qiansimen Bridge: one tower shaped like a weaving shuttle with a long eye, nine pairs of cables in one plane, a deep truss deck."""
    top, deck = 216, 84
    out = shape(NEAR, f"M{x - 9} 0 C{x - 12} 40 {x - 19} 64 {x - 19} 92 C{x - 19} 130 {x - 6} 176 {x - 3.5} {top} L{x + 3.5} {top} "
                      f"C{x + 6} 176 {x + 19} 130 {x + 19} 92 C{x + 19} 64 {x + 12} 40 {x + 9} 0Z M{x} 104 Q{x - 13} 128 {x} 158 Q{x + 13} 128 {x} 104Z")
    ropes = "".join(f"M{x} {208 - i * 6} L{x - 34 - i * 11} {deck + 9} M{x} {208 - i * 6} L{x + 30 + i * 10} {deck + 9} " for i in range(9))
    out += stroke(NEAR, 1.5, ropes) + boxes(NEAR, (a, b - a, deck + 11, deck), (a + 40, 8, deck), (b - 36, 8, deck))
    truss = points([(a + 4 + i * 9, deck + 2 + 7 * (i % 2)) for i in range(int((b - a - 8) / 9) + 1)], False)
    return out + by_day(stroke(MID, 1.6, truss)) + lamps(along((a + 8, deck + 13), (b - 8, deck + 13), 15), 3.6) + lamps([(x - 13, h) for h in (112, 134)] + [(x + 13, h) for h in (112, 134)], 3, WINDOW)


def hongyadong(x):
    """Hongyadong: a wide, uneven pile of timber galleries on stilts against the cliff, each pavilion under its own upturned roof."""
    halls = ((x, 64, 104), (x + 56, 92, 160), (x + 140, 62, 128), (x + 196, 44, 90))  # left, width, top
    bodies, glows, skirts, roofs, lanterns = "", "", "", "", []
    for a, w, top in halls:
        bodies += poly(NEAR, *rect(a, w, top))
        glows += glow(rect(a, w, top), share=.5, warm=.7, gap=8, floor=14, w=5, tall=8, margin=5, base=54, top=top + 2, day=MID)
        roofs += eaves(NEAR, a + w / 2, top, top + 14 + w * .1, w / 2 + 12, w * .2, 7)
        lanterns += [(a - 10, top + 8), (a + w + 10, top + 8)]
        for h in range(int(top) - 28, 56, -28):
            skirts += poly(NEAR, (a - 8, h + 5), (a - 3, h), (a + w + 3, h), (a + w + 8, h + 5), (a + w + 3, h + 3.5), (a - 3, h + 3.5))
    base = poly(NEAR, (x - 10, 0), (x - 10, 46), (x + 240, 46), (x + 240, 0))
    cliff = poly(NEAR, *trace(f"M{x + 232} 0 L{x + 232} 100 C{x + 246} 112 {x + 266} 112 {x + 278} 98 C{x + 292} 80 {x + 290} 40 {x + 306} 0"))
    rim = sum((along((a - 6, top + 3), (a + w + 6, top + 3), 11) for a, w, top in halls), [])
    return cliff + bodies + skirts + base + glows + roofs + lamps(rim, 3, WINDOW) + lamps(lanterns, 4.5)


def finance(x):
    """World Financial Center, 339 m: one slim straight glass shaft and a plain, slightly narrower crown."""
    shaft = mirror(x, (26, 0), (26, 318), (21, 322), (21, 346))
    lines = "".join(f"M{x + dx} 40 L{x + dx} 314 " for dx in (-10, -1, 8, 17))
    return (facade(MID, shaft, floor=0, sun=0) + by_day(stroke(FAR, 1.6, lines))
            + "".join(glow(shaft, share=.5, warm=.08, gap=9, w=3.5, tall=8, base=a, top=b) for a, b in ((250, 314), (176, 226)))
            + lights([[(x - 16 + i * 7, h, 4.5) for i in range(5)] for h in (342, 332)], 7, .98, 0) + beacon(x, 348))


def liziba(x, ground, a, b):
    """Liziba: a plain block of flats on the slope, and Line 2 of the monorail running through it a third of the way up, from a to b."""
    w, top, rail = 124, ground + 130, ground + 44
    block = rect(x, w, top, ground)
    out = facade(NEAR, block, floor=0, sun=.24) + boxes(NEAR, (x + 84, 22, top + 9, top), (x + 14, 3, top + 16, top)) + box(FAR, x, w, rail + 22, rail - 2) + box(NEAR, a, b - a, rail + 6, rail)
    out += "".join(poly(NEAR, (c - 3.5, 0), (c - 3.5, rail - 8), (c - 9, rail), (c + 9, rail), (c + 3.5, rail - 8), (c + 3.5, 0)) for c in (x - 50, x + w + 26))
    cars = [x - 36 + i * 37 for i in range(3)]
    train = "".join(poly(LIGHT, (c, rail + 6), (c, rail + 20), (c + (29 if i == 2 else 35), rail + 20), (c + 35, rail + 13), (c + 35, rail + 6)) for i, c in enumerate(cars))
    panes = [(c + 4 + j * 10, rail + 17, 6) for c in cars for j in range(3)]
    train += by_day(strips(NEAR, 5, panes)) + by_night(strips(WARM, 5, panes))
    stop, window = (cars[0], rail + 20, 109, 14), (a, rail + 20, b - a, 14)
    out += live(train, stop, passing(stop, window), 24, window)
    out += glow(block, share=.45, warm=.4, gap=11, floor=12, w=5, base=rail + 28, day=MID) + glow(block, share=.3, warm=.4, gap=11, floor=12, w=5, base=ground + 6, top=rail, day=MID) + lights([[(x + 8 + i * 12, rail + 19, 8) for i in range(10) if x + 8 + i * 12 > cars[2] + 38]], 6, .97, 0)
    return out


def skyline(*steps):
    """One outline for a whole row of roofs, side by side: (left, right, height), or with a fourth number a roof that slopes to it."""
    return [(steps[0][0], 0)] + [corner for a, b, h, *end in steps for corner in ((a, h), (b, end[0] if end else h))] + [(steps[-1][1], 0)]


def homes(c, h, w=44):
    """A tower of flats beside Raffles City, with a crown in two steps that is lit at night."""
    return mirror(c, (w / 2, 0), (w / 2, h - 16), (w / 2 - 7, h - 16), (w / 2 - 7, h - 7), (w / 2 - 14, h - 7), (w / 2 - 14, h))


def chongqing():
    """Yuzhong from the north bank of the Jialing: Raffles City at the tip with towers of flats right beside it, Qiansimen Bridge,
    Hongyadong under the towers of Jiefangbei, and Liziba upstream closing the right end. Nanshan closes the left one."""
    nanshan = poly(FAR, *trace("M150 0 C176 30 190 92 226 96 C248 98 256 84 274 86 C304 88 310 140 344 140 C378 140 388 60 420 0"))
    city = skyline((640, 668, 170, 182), (668, 708, 160), (708, 722, 176), (722, 786, 168),
                   (786, 812, 208, 222), (812, 852, 196), (852, 862, 236), (862, 884, 246), (884, 892, 236), (892, 966, 216),
                   (966, 1034, 238), (1034, 1104, 250), (1104, 1140, 228, 216), (1140, 1158, 240), (1158, 1170, 232), (1170, 1220, 190))
    beside = [mirror(646, (20, 0), (20, 226), (16, 226), (16, 234)), homes(692, 208), homes(738, 190)]
    crown = lamps([p for c, h in ((692, 208), (738, 190)) for p in along((c - 12, h - 11), (c + 12, h - 11), 8)], 3) + lights([[(632 + i * 8, 231, 5) for i in range(4)]], 5, .98, 0)
    near = [mirror(930, (17, 0), (17, 262), (12, 266), (12, 272)), mirror(1052, (18, 0), (18, 280), (14, 290))]
    hill = poly(NEAR, *trace("M1130 0 C1150 50 1180 70 1210 70 L1326 70 C1350 70 1352 100 1376 100 C1404 100 1408 30 1446 6 L1446 0"))
    return (nanshan + poly(FAR, *city) + glow(city, share=.08, warm=.25, gap=12, floor=15, base=150)
            + "".join(facade(MID, b, sun=0, floor=24) for b in beside) + "".join(facade(MID, b, sun=0, floor=0) for b in near) + "".join(glow(b, share=.3, warm=.25, gap=10, base=low, top=h) for b, low, h in zip(beside, (64, 100, 130), (222, 188, 170)))
            + crown + "".join(glow(b, share=.14, warm=.15, base=170) for b in near)
            + finance(990) + raffles(450) + box(MID, 676, 204, 40) + qiansimen(770, 646, 880) + hongyadong(868)
            + hill + liziba(1206, 70, 1110, 1366) + trees(NEAR, 1420, 1490, 48, 4)
            + land(8) + water(150, 1140, 5, [(372, 56), (488, 50), (598, 50), (770, 34), (904, 60), (970, 80), (1040, 60), (1086, 40)]))
