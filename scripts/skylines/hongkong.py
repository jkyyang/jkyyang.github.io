from .common import *

# Heights are the ones seen from Tsim Sha Tsui, where Two IFC stands at the water and far above the rest: Two IFC 380 (412 m),
# Central Plaza .82 of it, Bank of China .68 with its masts, The Center .66, Victoria Peak .63, HSBC a third.


def bands(outline, floors, **how):
    """Lit windows in a few groups of floors, (low, high), with dark floors between."""
    return "".join(glow(outline, base=low, top=high, **how) for low, high in floors)


def cross(x0, x1, h0, h1):
    return f"M{x0} {h0} L{x1} {h1} M{x0} {h1} L{x1} {h0} "


def bank_of_china(x):
    """A square shaft cut by its diagonals into four prisms that stop at different heights under sloping glass roofs, and two masts.
    A dark and a paler face, and only the diagonal braces pale on the glass."""
    l, r, top = x - 23, x + 23, 224
    f, a, b, c = 40, 82, 124, 166                           # the foot, then storeys 25, 38 and 51
    outline = [(l, 0), (l, top), (x, top - 24), (x, c + 13), (r - 11.5, c), (r - 11.5, b + 13), (r, b), (r, 0)]
    lines = cross(l, r, f, a) + cross(l, r, a, b) + cross(l, r - 11.5, b, c) + cross(l, x, c, top - 24)
    edges = f"M{l} {f} L{r} {f}"
    masts = boxes(NEAR, (l + 3, 2.6, 260, top - 6), (l + 10, 2.6, 252, top - 12))
    lit_side = [(x, f), (x, c + 13), (r - 11.5, c), (r - 11.5, b + 13), (r, b), (r, f)]  # The left side would be lost against the sky
    return (masts + poly(NEAR, *outline) + poly(MID, *lit_side) + by_day(stroke(FAR, 1.6, edges) + stroke(LIGHT, 1.8, lines))
            + by_night(stroke(LIGHT, 1.8, lines)) + beacon(l + 4.3, 260))


def hsbc(x):
    """Low among its neighbours: a broad slab hung from two ladder masts by five rows of trusses like coat hangers. Cranes on top."""
    top = 140
    outline = [(x - 29, 0), (x - 29, top - 10), (x - 17, top - 10), (x - 17, top), (x + 17, top), (x + 17, top - 10), (x + 29, top - 10), (x + 29, 0)]
    hang = "".join(f"M{x - 27} {h - 9} L{x - 10} {h} L{x} {h - 9} L{x + 10} {h} L{x + 27} {h - 9} " for h in range(36, 130, 23))
    cranes = stroke(NEAR, 2, f"M{x - 10} {top} L{x - 10} {top + 9} L{x - 24} {top + 4} M{x + 10} {top} L{x + 10} {top + 9} L{x + 22} {top + 13}")
    return (cranes + facade(NEAR, outline, floor=0, sun=0) + boxes(MID, (x - 11.5, 3, top), (x + 8.5, 3, top))
            + by_day(stroke(FAR, 1.8, hang)) + by_night(stroke(LIGHT, 1.8, hang))
            + bands(rect(x - 29, 58, top - 10), [(64, 74), (110, 120)], share=.7, warm=.15, gap=8))


def two_ifc(x):
    """A straight pale shaft that narrows in small steps over its top quarter to a round crown of upright fins. No spire."""
    top = 380
    outline = mirror(x, (28, 0), (28, 262), (26, 265), (26, 304), (23.5, 307), (23.5, 334), (20.5, 338), (20.5, top - 24), (18, top - 20))
    fins = [(x + a - 2, 4, top - (9 if abs(a) > 11 else 3 if abs(a) > 5 else 0), top - 22) for a in (-16, -9.6, -3.2, 3.2, 9.6, 16)]
    ribs = "".join(f"M{x + a} 14 L{x + a} {top - 26} " for a in (-1, 8.5, 18))
    return (facade(NEAR, outline, floor=0) + boxes(NEAR, *fins) + by_day(stroke(MID, 2, ribs)) + by_night(boxes(WINDOW, *fins))
            + bands(outline, [(78, 128), (172, 232), (278, 330)], share=.5, warm=.08) + beacon(x, top + 3))


def central_plaza(x):
    """Three-sided, so an edge runs up the middle; a stepped pyramid; a mast as long as a quarter of it, with four neon bars."""
    top = 312
    outline = mirror(x, (23, 0), (23, 216), (19, 219), (19, 224), (11, 231), (11, 236), (4.5, 242), (1.5, 244), (1.5, top))
    bars = [(x - 3.5, 256 + i * 9, 7) for i in range(4)]
    return (facade(NEAR, outline, floor=16, sun=.5, top=216) + by_night(strips(WINDOW, 4, bars) + strips(WARM, 3, [(x - 16, 228, 32)]))
            + bands(outline, [(110, 150), (172, 210)], share=.5, warm=.1) + beacon(x, top))


def the_center(x):
    """A folded shaft, a stepped pointed top and one thin spire. At night bars of light across it, closer together towards the top."""
    top = 252
    outline = mirror(x, (21, 0), (21, 198), (15, 205), (15, 210), (7, 217), (1.5, 221), (1.5, top))
    bars = [(x - 18, h, 36) for h in (80, 110, 136, 158, 175, 188, 197)]
    return poly(NEAR, *outline) + by_day(stroke(MID, 2, f"M{x - 7} 20 L{x - 7} 198 M{x + 7} 20 L{x + 7} 198")) + by_night(strips(LIGHT, 2.5, bars)) + beacon(x, top)


def convention_centre(x):
    """On its own island at the water: a high curved roof shell in the middle over two lower ones that reach out like the wings of a seabird.
    Flat, wide, round curves, no points. A glass wall faces the harbour."""
    shells = ((x - 84, 148, 44, 70), (x + 84, 148, 44, 70), (x, 172, 60, 110))  # middle, width, foot, crest
    arch = lambda cx, w, low, top, lift=0: (f"M{cx - w / 2 + lift * 3} {low + 6 - lift} C{cx - w * .3} {top - lift} {cx - w * .12} {top - lift} {cx} {top - lift} "
                                            f"C{cx + w * .12} {top - lift} {cx + w * .3} {top - lift} {cx + w / 2 - lift * 3} {low + 6 - lift}")
    out = box(NEAR, x - 126, 252, 46) + "".join(poly(NEAR, *trace(arch(cx, w, low, top) + f"L{cx + w / 2 - 12} {low} L{cx - w / 2 + 12} {low}Z")) for cx, w, low, top in shells)
    edges = "".join(arch(cx, w, low, top, 2.6) for cx, w, low, top in shells)
    glass = [[(x - 117 + i * 15, 34, 9) for i in range(16)]]
    return (out + stroke(LIGHT, 2, edges) + lights(glass, 11, share=.85, warm=.8, day=MID)
            + lamps([(x - 158, 50), (x - 84, 72), (x, 112), (x + 84, 72), (x + 158, 50)], 3.5))


def peak():
    """Two hills behind the row, as from the harbour: the long one behind Admiralty, then Victoria Peak, the higher, right of Two IFC.
    Two masts on the summit."""
    ridge = trace("M430 0 C466 40 500 112 544 146 C572 168 596 184 628 190 C660 196 690 186 724 188 C764 190 800 172 834 158 "
                  "C852 151 870 148 888 150 C916 153 936 178 968 196 C1000 214 1020 236 1056 242 C1076 245 1096 246 1112 240 "
                  "C1140 230 1160 226 1184 206 C1210 184 1226 176 1246 150 C1270 118 1284 110 1300 80 C1316 50 1330 22 1346 0Z")
    road = [(480, 66), (524, 126), (588, 166), (640, 184), (1036, 230), (1180, 202), (1236, 156), (1280, 104), (1312, 50)]
    return poly(FAR, *ridge) + boxes(FAR, (1080, 2.4, 258, 240), (1090, 2.4, 254, 240)) + lamps(road, 3)


def star_ferry(x):
    """46 m long, the same at both ends: a dark hull, a white upper deck with open sides, a wheelhouse near each end and one funnel."""
    n = 128
    hull = poly(MID, (x, 15), (x + 7, 1), (x + n - 7, 1), (x + n, 15))
    decks = boxes(NEAR, (x + 5, n - 10, 26, 15)) + boxes(LIGHT, (x + 2, n - 4, 17, 14.5), (x + 9, n - 18, 38, 26), (x + 5, n - 10, 41, 38), (x + 16, 14, 49, 41), (x + n - 30, 14, 49, 41))
    funnel = boxes(NEAR, (x + n / 2 - 6, 12, 62, 41)) + boxes(LIGHT, (x + n / 2 - 6, 12, 56, 53))
    lower = [(x + 10 + i * 9, 24, 5) for i in range(13)]
    upper = [(x + 13 + i * 9, 35, 5) for i in range(12)]
    return (hull + decks + funnel + by_day(strips(LIGHT, 4, lower) + strips(NEAR, 5, upper)) + by_night(strips(WARM, 4, lower) + strips(WARM, 5, upper)))


def junk(x):
    """A three-masted junk: battened sails with a round, scalloped edge aft."""
    hull = poly(MID, *trace(f"M{x - 44} 24 L{x - 34} 2 L{x + 30} 2 L{x + 44} 17 L{x + 28} 13 L{x - 26} 13Z"))
    out, battens = "", ""
    for cx, foot, top, w in ((x + 2, 22, 108, 36), (x + 37, 22, 74, 20), (x - 33, 28, 64, 16)):
        tall = top - foot
        out += box(NEAR, cx - 1.2, 2.4, top + 6, 10)
        out += poly(NEAR, *trace(f"M{cx + w * .3} {foot} L{cx - w * .62} {foot + 3} C{cx - w * .95} {foot + tall * .3} {cx - w} {foot + tall * .7} {cx - w * .3} {top} L{cx + w * .36} {top - tall * .22}Z"))
        battens += "".join(f"M{cx + w * .31} {foot + tall * t - 2} L{cx - w * (.66 + .5 * t * (1.25 - t))} {foot + tall * t + 5} " for t in (.2, .4, .6))
    return out + hull + by_day(stroke(MID, 1.6, battens)) + by_night(stroke(FAR, 1.6, battens)) + lamps([(x + 36, 20), (x - 38, 27)], 3)


def hongkong():
    """The row seen from Tsim Sha Tsui, closed at the water: Wan Chai at the left, Central under Two IFC, Sheung Wan running out at the
    right, the Peak behind. Everything but the landmarks is one quiet mass."""
    wan_chai = [rect(x, w, h) for x, w, h in ((434, 30, 112), (464, 42, 130), (503, 26, 126), (529, 22, 140), (551, 26, 124), (577, 22, 148), (599, 26, 122), (625, 24, 158), (649, 28, 140))]
    central = [rect(677, 290, 116), rect(727, 38, 200), rect(769, 32, 138), rect(872, 30, 126), rect(904, 34, 154)]
    west = [rect(x, w, h) for x, w, h in ((1010, 34, 128), (1044, 36, 182), (1080, 28, 142), (1144, 26, 160), (1170, 24, 132), (1194, 26, 150),
                                          (1220, 22, 116), (1242, 24, 128), (1266, 20, 96), (1286, 22, 104), (1308, 18, 76))]
    back = wan_chai + central + west
    return (peak() + "".join(poly(MID, *b) for b in back)
            + "".join(glow(b, share=.3, warm=.15, base=64) for b in wan_chai[2:] + central[1:])
            + "".join(glow(b, share=.3, warm=.25, gap=8, w=3.5, margin=2, base=64) for b in west)
            + central_plaza(480) + convention_centre(400) + bank_of_china(702) + hsbc(838) + two_ifc(984) + the_center(1124)
            + land(12) + water(165, 1435, 5, [(480, 30), (702, 36), (838, 40), (984, 44), (1124, 30)]) + star_ferry(552) + junk(1310))
