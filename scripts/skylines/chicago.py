import math

from .common import *

K = 380 / 527  # Units for a metre: the taller mast of Willis Tower reaches 380.


def rooms(outline, groups, warm=.12, **more):
    """Lit windows in a few groups, each (from, to, share) in heights. The floors between them stay dark."""
    return "".join(glow(outline, share, warm, base=low, top=high, **more) for low, high, share in groups)


def willis(x):
    """Willis Tower from the south-east, 442 m: nine square tubes seen corner on, so five columns. The outer ones stop at floor 66, the
    fourth at floor 90, and the second and third reach the roof with the two white masts, the left one taller. In front the corner
    tube ends at floor 50. Dark louvre bands lie where the tubes end."""
    t = 14
    body = [(x, 0), (x, 191), (x + t, 191), (x + t, 318), (x + 3 * t, 318), (x + 3 * t, 261), (x + 4 * t, 261), (x + 4 * t, 191), (x + 5 * t, 191), (x + 5 * t, 0)]
    bands = strips(MID, 4, [(x, 92, 5 * t), (x, 187, 5 * t), (x + t, 257, 3 * t), (x + t, 313, 2 * t)])
    edges = stroke(MID, 1.6, "".join(f"M{x + i * t} 60 L{x + i * t} {h} " for i, h in ((1, 185), (2, 311), (3, 255), (4, 185))))
    masts = (boxes(NEAR, (x + t + 4, 6, 334, 318), (x + 2 * t + 4, 6, 331, 318))
             + stroke(LIGHT, 2.6, f"M{x + t + 7} 334 L{x + t + 7} 380 M{x + 2 * t + 7} 331 L{x + 2 * t + 7} 374"))
    lit = rooms(body, [(60, 88, .3), (96, 150, .7), (150, 183, .12), (192, 232, .6), (232, 253, .15), (262, 309, .45)], gap=7, w=3.5, margin=1.75, floor=9)
    return facade(NEAR, body, sun=0, base=60, floor=9, thick=1.6) + bands + edges + masts + lit + beacon(x + t + 7, 380) + beacon(x + 2 * t + 7, 374)


def hancock(x):
    """875 North Michigan, 344 m: one even taper to a flat roof that is 0.6 of the base, five X braces that shrink with it, and two
    masts, the right one longer. At night a white band runs under the roof."""
    roof, tier = 248, 49.6
    half = lambda h: 29 - 11.5 * h / roof
    body = mirror(x, (29, 0), (17.5, roof))
    braces = ""
    for i in range(1, 5):
        a, b = i * tier, (i + 1) * tier
        braces += (f"M{x - half(a) + 1} {a} L{x + half(b) - 1} {b} M{x + half(a) - 1} {a} L{x - half(b) + 1} {b} "
                   f"M{x - half(a)} {a} L{x + half(a)} {a} ")
    masts = (boxes(NEAR, (x - 14, 28, roof + 6, roof), (x - 10, 5, roof + 22, roof), (x + 5, 5, roof + 26, roof))
             + stroke(LIGHT, 2.4, f"M{x - 7.5} {roof + 22} L{x - 7.5} 311 M{x + 7.5} {roof + 26} L{x + 7.5} 330"))
    lit = (rooms(body, [(62, 98, .7), (104, 146, .25)], gap=8) + rooms(body, [(152, 198, .8), (204, 240, .55)], warm=.4, gap=8)
           + by_night(strips(WINDOW, 3, [(x - 15.5, roof - 3, 31)])))
    return (facade(NEAR, body, base=60, floor=0) + stroke(FAR, 2.2, braces) + masts + lit + beacon(x - 7.5, 311) + beacon(x + 7.5, 330))


def marina(x):
    """One of Marina City's two round towers, 179 m: the lower third is an open parking ramp, then a plain break, then stacks of
    half-round balconies like the kernels of a corncob, and a narrow drum on the flat roof."""
    side, kernels = [(13.5, 0), (13.5, 50), (12, 51), (12, 56)], []
    for i in range(14):
        h = 57 + i * 6.6
        side += [(13, h), (15.5, h + 1.6), (15.5, h + 4.8), (13, h + 6.4)]
        kernels.append([(x - 13.2 + c * 9.5, h + 5, 7.4) for c in range(3)])
    side += [(13, 150), (5, 150), (5, 162)]
    ramp = by_day(strips(FAR, 1.8, [(x - 11.5, h, 23) for h in (32, 38, 44)]))
    return poly(MID, *mirror(x, *side)) + ramp + lights(kernels, 3.4, .5, .4, FAR) + lamps([(x, 163)], 4, WINDOW)


def wheel(x, h=88, r=38):
    """Navy Pier's Centennial Wheel, 60 m: a thin double rim, straight spokes and closed cabins on splayed legs, drawn larger than life."""
    turn = [(math.cos(math.tau * i / 14), math.sin(math.tau * i / 14)) for i in range(14)]
    spokes = "".join(f"M{x} {h} L{x + r * c:.1f} {h + r * s:.1f} " for c, s in turn)
    cabins = "".join(circle(NEAR, x + (r + 1) * c, h + (r + 1) * s - 2, 3.4) for c, s in turn)
    rim = [(x + r * math.cos(math.tau * i / 28), h + r * math.sin(math.tau * i / 28)) for i in range(28)]
    turning = by_day(stroke(FAR, 1.8, spokes)) + by_night(stroke(LIGHT, 1.6, spokes)) + ring(LIGHT, 2.4, x, h, r) + cabins + lamps(rim, 3, WINDOW)
    # It turns behind its legs, which carry a lamp of their own where they cross the rim.
    return (live(turning, (x - r - 8, h + r + 8, 2 * r + 16, 2 * r + 16), seconds=60, behind=True)
            + stroke(NEAR, 4, f"M{x - 28} 18 L{x} {h} L{x + 28} 18") + circle(NEAR, x, h, 5) + lamps([rim[19], rim[23]], 3, WINDOW))


def profile(*blocks):
    """One outline for a row of boxes (x, width, height) that stand side by side and behind each other."""
    xs = sorted({x for b in blocks for x in (b[0], b[0] + b[1])})
    out = [(xs[0], 0)]
    for a, b in zip(xs, xs[1:]):
        h = max([top for x, w, top in blocks if x <= a and b <= x + w] or [0])
        out += [(a, h), (b, h)]
    return out + [(xs[-1], 0)]


def trump(x):
    """Trump Tower from the south-east, 357 m to the roof and 423 m with the spire: seen narrow, with steps on the right at floors 16 and
    51 and on the left at floor 29, a small top block and a thin spire."""
    steps = [(0, 0), (0, 83), (7, 83), (7, 240), (11, 240), (11, 257), (23, 257), (23, 270), (29, 270), (29, 257), (41, 257), (41, 240), (45, 240),
             (45, 151), (52, 151), (52, 47), (58, 47), (58, 0)]
    body = [(x + u, h) for u, h in steps]
    return (facade(MID, body, sun=0, base=150, top=240) + stroke(LIGHT, 2.4, f"M{x + 26} 270 L{x + 26} 305")
            + rooms(body, [(90, 146, .3), (150, 196, .55), (196, 236, .3)], warm=.1, gap=8) + beacon(x + 26, 305))


def regis(x):
    """St. Regis, 363 m: three joined glass stems, the tallest at the left, each swelling and narrowing in stacked blocks, with the
    neighbours out of step. One open dark floor lies near the top."""
    stems, joints, lit = [], [], ""
    for i, top in ((2, 123), (1, 184), (0, 262)):
        c, side, h = x + 12 + i * 20, [], 0
        while h < top:
            wide = (h // 31 + i) % 2
            side += [(13 if wide else 10, h), (10 if wide else 13, min(h + 31, top))]
            joints += [(c - 8, h, 16)] if h > 60 else []
            h += 31
        stems.append(mirror(c, *side))
        lit += rooms(stems[-1], [(top - 62, top - 31, .6), (top - 31, top, .2)], warm=.1, gap=7, w=3.5, margin=3)
    return "".join(poly(MID, *stem) for stem in stems) + by_day(strips(FAR, 1.8, joints) + strips(NEAR, 3, [(x + 3, 243, 18)])) + lit


def aon(x):
    """The Aon Center, 346 m: one plain white slab with a flat top and fine upright piers from the ground to the roof, the palest tower
    of the row. Its top is lit."""
    body = rect(x, 40, 249)
    piers = stroke(MID, 1.6, "".join(f"M{x + 8 + i * 8} 60 L{x + 8 + i * 8} 243 " for i in range(4)))
    return (poly(FAR, *body) + by_day(piers) + rooms(body, [(70, 150, .2), (150, 236, .3)], warm=.08, gap=8, w=3, tall=6, margin=3)
            + by_night(strips(WINDOW, 4, [(x + 3, 247, 34)])))


def prudential(x):
    """Two Prudential Plaza, 303 m: a slab whose top steps in on both sides like chevrons to a pyramid and a thin spire."""
    body = mirror(x, (20, 0), (20, 150), (15, 158), (15, 168), (10, 176), (10, 186), (5, 194), (0, 208))
    return (facade(MID, body, base=60, top=150) + stroke(LIGHT, 2, f"M{x} 206 L{x} 222")
            + rooms(body, [(64, 146, .25)], warm=.08, gap=8) + lamps([(x, 196)], 4, WINDOW))


def crain(x):
    """The Crain Communications Building, 177 m: a slim block whose top is cut off on a slope, a white diamond that faces the park,
    split by a slit down its middle."""
    body = [(x - 19, 0), (x - 19, 98), (x, 128), (x + 19, 98), (x + 19, 0)]
    face = [(x, 124), (x + 15, 100), (x, 76), (x - 15, 100)]
    return (facade(NEAR, body, sun=0, base=58, top=76) + by_day(poly(LIGHT, *face)) + by_night(poly(MID, *face) + stroke(WINDOW, 2, points(face)))
            + stroke(NEAR, 2, f"M{x} 124 L{x} 76") + rooms(body, [(58, 76, .45)], warm=.1, gap=8))


def lakepoint(x):
    """Lake Point Tower, 197 m: dark curved glass on a three-armed plan, alone by the water at the north end, with a round room on its
    flat roof."""
    body = mirror(x, (18, 0), (18, 134), (16, 139), (7, 139), (7, 146))
    return facade(NEAR, body, base=58, top=134, floor=9, thick=1.6) + rooms(body, [(60, 96, .5), (96, 132, .3)], warm=.4, gap=8, floor=9)


def chicago():
    # The view from the Adler Planetarium: one long wall along the lake. Willis is the peak at the left, one quiet mass at half its height carries the line over the Loop, and it
    # rises again to Trump, Two Prudential, the Aon Center and St. Regis, then slopes down past 875 North Michigan to Lake Point Tower
    # and Navy Pier. Everything else is one pale mass. Its own shape is the crown of 311 South Wacker left of Willis.
    far = profile((296, 40, 64), (330, 30, 104), (356, 36, 80), (390, 32, 190), (398, 16, 206), (508, 44, 180), (552, 50, 198), (602, 46, 186),
                  (648, 52, 172), (700, 46, 188), (746, 50, 178), (796, 40, 200), (836, 44, 214), (930, 120, 120),
                  (1036, 34, 170), (1068, 44, 140), (1110, 30, 182), (1138, 30, 146), (1166, 40, 120), (1204, 30, 150), (1232, 30, 108), (1260, 30, 80))
    mid = profile((306, 50, 70), (630, 48, 128), (1226, 36, 86))
    lit = ("".join(glow(rect(*b), .1, .2, base=64, gap=10) for b in ((390, 32, 190), (552, 50, 198), (700, 46, 188), (1110, 30, 182), (1204, 30, 150)))
           + by_night(strips(WINDOW, 4, [(399, 202, 14)])))
    homes = "".join(glow(rect(*b), .3, .4, base=60) for b in ((630, 48, 128), (1068, 44, 140)))
    pier = box(NEAR, 1296, 90, 22) + poly(NEAR, *trace("M1352 0 L1352 28 C1360 42 1380 42 1388 28 L1388 0Z"))
    return (poly(FAR, *far) + lit + poly(MID, *mid) + homes
            + trump(864) + aon(962) + prudential(942) + regis(1014) + marina(770) + marina(808)
            + willis(438) + crain(916) + hancock(1166) + lakepoint(1268) + pier + wheel(1326, 76, 32)
            + trees(NEAR, 262, 1150, 48) + trees(NEAR, 1196, 1250, 44, 3)
            + land(10) + water(640, 1452, 4, [(916, 30), (1166, 40), (1326, 54)]))
