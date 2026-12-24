from .common import *

# Lujiazui in one wide look, with the Oriental Pearl upright in the very middle. It stands nearest to the river, so it looks tallest: 380.
# Shanghai Tower, far taller but twice as far away, comes second, and Jin Mao and the World Financial Center stay under both.


def tall(color, x, h0, h1, lefts, w=3):
    """Tall window strips between two heights."""
    return strips(color, h1 - h0, [(x + a, h1, w) for a in lefts])


def ball(x, h, r, bands=()):
    """A sphere of the Pearl: lit from the left by day, glowing at night, with pale bands around it."""
    lines = "".join(f"M{x - w} {h + up} Q{x} {h + up - sag} {x + w} {h + up}" for up, sag in bands for w in [(r * r - up * up) ** .5 - 1])
    return (circle(NEAR, x, h, r) + by_day(circle(MID, x - r * .15, h + r * .15, r * .76) + stroke(LIGHT, 2.4, lines))
            + by_night(circle(LIGHT, x, h, r - 2) + stroke(WINDOW, 2.4, lines)))


def pearl(x):
    """Oriental Pearl from the front, the same on both sides: slanting legs, the large sphere, straight columns with a row of small balls
    between them, the smaller sphere, a ball on the shaft and a mast in steps. At its foot the low hall with a glass dome at each side."""
    legs = "".join(poly(NEAR, (x + s * 60, 0), (x + s * 49, 0), (x + s * 9, 82), (x + s * 20, 82)) for s in (-1, 1))
    posts = (-20, -4.5, 11)
    columns = boxes(NEAR, *((x + a, 9, 224) for a in posts)) + by_day(boxes(MID, *((x + a, 3, 216, 128) for a in posts)))
    pods = (143, 159, 175, 191, 207)
    beads = "".join(circle(NEAR, x, h, 6.2) for h in pods)
    mast = tower(NEAR, x, (6.5, 258), (6.5, 281), (9, 285), (4.4, 305), (4.4, 323), (2.9, 326), (2.9, 347), (1.5, 350), (1.5, 380))
    balls = ball(x, 98, 32, [(8, 6), (-6, 6)]) + ball(x, 238, 25, [(5, 5)]) + ball(x, 295, 10)
    arches = [-54 + i * 9.5 for i in range(12)]
    hall = (box(NEAR, x - 60, 120, 56) + box(NEAR, x - 63, 126, 61, 56) + by_day(tall(MID, x, 12, 46, arches, 4))
            + by_night(tall(WARM, x, 12, 46, arches[1::2], 4) + tall(MID, x, 12, 46, arches[::2], 4)))
    domes = ""
    for s in (-1, 1):
        c = x + s * 88
        ribs = f"M{c - 32.5} 36 Q{c} 22 {c + 32.5} 36 M{c - 26} 56 Q{c} 47 {c + 26} 56 M{c} 69 Q{c - 19} 38 {c - 12} 5 M{c} 69 Q{c + 19} 38 {c + 12} 5"
        domes += (circle(NEAR, c, 36, 33) + box(NEAR, c - 34, 68, 14) + by_day(circle(MID, c - 5, 41, 24) + stroke(FAR, 1.8, ribs))
                  + by_night(circle(MID, c, 36, 31) + stroke(LIGHT, 1.8, ribs)))
    night = (by_night(boxes(WINDOW, *((x + a + 3, 3, 214, 134) for a in posts)))
             + lamps([(x, h) for h in pods], 5.5) + lamps(along((x, 264), (x, 278), 7) + along((x, 310), (x, 344), 8.5), 2.8, WINDOW))
    return legs + columns + beads + mast + balls + hall + domes + night + beacon(x, 380)


def jin_mao(x):
    """Jin Mao: many tiers, each flaring at its top like eaves, shorter and narrower upward, then a petal crown and a needle. Its eaves are
    lit bands at night."""
    tiers, half, h, edges = [], 17, 0, []
    for i, step in enumerate((44, 35, 28, 22, 18, 14, 11.5, 9.5, 7.5, 6, 5, 4)):
        lip = min(8, step * .6) if i else 0
        tiers += [(half - 1.2, h), (half - 1.2, h + step - lip), (half + 1.4, h + step)]
        h += step
        edges.append((x - half - 1.4, h - 1, 2 * half + 2.8))
        half -= .45 if i < 6 else 1.3
    outline = mirror(x, *tiers, (half, h), (5, h + 3), (4, h + 8), (2, h + 12), (1, h + 14), (1, 224))
    return (facade(NEAR, outline, floor=0) + by_day(tall(MID, x, 50, 156, (-2, 4.5, 11), 2) + strips(FAR, 2, edges[1:]))
            + glow(outline, share=.8, warm=.3, base=52, top=158, gap=7, margin=4) + by_night(strips(WARM, 2.4, [(a + 1, t - 1.2, w - 2) for a, t, w in edges[1:]])) + lamps([(x, 212)], 4.5))


def wfc(x):
    """World Financial Center, its broad side: nearly straight edges, a flat top and a trapezoid opening under a slim bridge. The sky shows
    through, and at night the opening is outlined."""
    body = [(x + 17.5, 0), (x + 17.5, 66), (x + 14, 245), (x + 10.5, 240), (x + 5.5, 213), (x - 5.5, 213), (x - 10.5, 240), (x - 14, 245), (x - 17.5, 66), (x - 17.5, 0)]
    bridge = poly(NEAR, (x - 14, 245), (x - 10.5, 240), (x + 10.5, 240), (x + 14, 245))
    rim = by_night(stroke(WINDOW, 2, f"M{x - 12.5} 242.5 L{x - 6.8} 211.5 L{x + 6.8} 211.5 L{x + 12.5} 242.5Z"))
    return facade(NEAR, body, top=208, sun=.4) + bridge + glow(body, share=.5, warm=.08, base=60, top=204, gap=8) + rim


def shanghai_tower(x):
    """Shanghai Tower: a soft column that narrows all the way up, one notch winding up its skin, the top cut on a slant. Quiet at night
    under a lit crown."""
    outline = trace(f"M{x - 25} 0 C{x - 25} 106 {x - 19} 220 {x - 13} 302 L{x - 11} 310 L{x + 11} 300 C{x + 17.5} 212 {x + 25} 106 {x + 25} 0Z", 6)
    d = f"M{x + 21} 49 C{x + 7.5} 106 {x - 16.5} 155 {x - 11} 220 C{x - 8.5} 253 {x - 7} 277 {x - 6} 305"
    notch = by_day(stroke(FAR, 2.4, d)) + by_night(stroke(MID, 2.4, d))
    belts = [(a + 2, h + .8, b - a - 4) for h in range(132, 285, 30) for a, b in spans(outline, h)]  # between its zones
    crown = by_night(strips(WINDOW, 3, [(a + 2, h, b - a - 4) for h in (289, 295) for a, b in spans(outline, h)]))
    return (facade(NEAR, outline, top=288, sun=.22, base=60) + by_day(strips(MID, 3.5, belts)) + by_night(strips(LIGHT, 2, belts)) + notch
            + glow(outline, share=.3, warm=.06, base=132, top=282, gap=8) + crown + beacon(x - 11, 310))


def block(x, w, h, top=0):
    """A quiet tower of the mass behind: flat, slanted (1), set back (2), with a mast (3) or round on top (4)."""
    if top == 1:
        return [(x, 0), (x, h - 14), (x + w, h), (x + w, 0)]
    if top == 2:
        return [(x, 0), (x, h - 12), (x + 6, h - 12), (x + 6, h), (x + w - 6, h), (x + w - 6, h - 12), (x + w, h - 12), (x + w, 0)]
    if top == 3:
        m = x + w / 2
        return [(x, 0), (x, h - 22), (m - 5, h - 22), (m - 5, h - 14), (m - 1.2, h - 14), (m - 1.2, h), (m + 1.2, h), (m + 1.2, h - 14), (m + 5, h - 14), (m + 5, h - 22), (x + w, h - 22), (x + w, 0)]
    if top == 4:
        return trace(f"M{x} 0 L{x} {h - 10} Q{x + w / 2} {h + 10} {x + w} {h - 10} L{x + w} 0Z", 4)
    return rect(x, w, h)


def shanghai():
    """All of Lujiazui over the Huangpu, as from the Bund: the Pearl in the middle as the one peak; at its left a closed row of lower
    towers; at its right more of them, then Jin Mao before the World Financial Center and Shanghai Tower as the high shoulder; a slope
    down to both ends."""
    far = [block(*b) for b in (
        (272, 36, 46), (304, 40, 66, 2), (340, 40, 100, 3), (376, 44, 84), (416, 42, 112, 2), (454, 44, 128, 1), (494, 42, 104), (532, 46, 140, 2),
        (574, 44, 152, 4), (614, 44, 124), (654, 46, 138, 1), (696, 50, 112), (740, 60, 96), (800, 62, 100),
        (860, 44, 140), (900, 40, 174, 2), (936, 40, 150), (1030, 52, 140), (1112, 50, 150, 2), (1158, 48, 162, 4), (1202, 44, 128),
        (1242, 42, 100, 2), (1280, 36, 72), (1312, 28, 48))]
    mid = [block(*b) for b in (
        (318, 40, 52), (354, 44, 70, 2), (396, 40, 60), (436, 46, 86, 1), (480, 46, 72), (524, 44, 92, 2), (566, 46, 76), (610, 50, 88, 4), (658, 40, 70),
        (916, 36, 96, 1), (948, 30, 80), (1032, 48, 84), (1114, 62, 96, 2), (1174, 46, 78), (1216, 48, 62, 2), (1260, 40, 50))]
    return ("".join(poly(FAR, *b) for b in far) + "".join(poly(MID, *b) for b in mid)
            + "".join(glow(b, share=.14, warm=.25, base=62, gap=10) for b in far) + "".join(glow(b, share=.2, warm=.25, base=60, gap=10) for b in mid)
            + wfc(1016) + jin_mao(984) + shanghai_tower(1094) + pearl(800)
            + trees(NEAR, 170, 284, 48) + trees(NEAR, 1316, 1430, 46, 3) + land(8)
            + water(240, 1360, 5, [(800, 64), (984, 28), (1094, 40)]))
