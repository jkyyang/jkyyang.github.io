import math

from .common import *


def panda_tower(x):
    """339 Tianfu Panda Tower: 339 m. One slim shaft on a base building, one pod from 61% to 76% of the height, a stepped mast above."""
    body = mirror(x, (30, 0), (30, 30), (15, 34), (13, 84), (7, 90), (6, 226), (11, 230), (20, 250), (21, 262), (17, 265), (17, 274), (12, 277),
                  (10, 288), (5, 291), (4.5, 316), (3, 318), (3, 344), (1.6, 346), (1.6, 380))
    return (poly(NEAR, *body) + poly(MID, (x - 13, 36), (x - 13, 84), (x - 7, 90), (x - 6, 226), (x - 2.5, 226), (x - 2.5, 90), (x - 6, 36))
            + stroke(LIGHT, 3, f"M{x - 19} 256 L{x + 19} 256") + stroke(FAR, 2.4, f"M{x - 15} 269.5 L{x + 15} 269.5")
            + by_day(strips(LIGHT, 7, [(x - 4.5, 311, 9), (x - 3, 337, 6), (x - 1.6, 366, 3.2)]))
            + by_night(strips(WINDOW, 3, [(x - 13, 244, 26), (x - 9, 282, 18)]))
            + lamps([(x, h) for h in range(104, 224, 20)], 3, WINDOW) + lamps([(x, 318), (x, 346)], 4, RED) + beacon(x, 380)
            + windows(x - 24, 22, 6, 1, 9, 0, 4, 5))


def anshun_bridge(x, up=16):
    """Anshun Bridge: a roofed hall from bank to bank on three round arches, the roofs stepping up to a double hall in the middle.
    `up` lifts the deck, so that the arches show over a train."""
    hole = "".join(f"M{x + s * 63 - 8} {h} Q{x + s * 63 - 8} {h + 8} {x + s * 63} {h + 8} Q{x + s * 63 + 8} {h + 8} {x + s * 63 + 8} {h} "
                   f"Q{x + s * 63 + 8} {h - 8} {x + s * 63} {h - 8} Q{x + s * 63 - 8} {h - 8} {x + s * 63 - 8} {h}Z" for s in (-1, 1) for h in [43 + up * .8])
    side, mid = 58 + up * 1.4, 79 + up * 1.4
    arches = (f"M{x + 146} 0 C{x + 130} {side} {x + 90} {side} {x + 74} 0 ", f"M{x + 50} 0 C{x + 30} {mid} {x - 30} {mid} {x - 50} 0 ",
              f"M{x - 74} 0 C{x - 90} {side} {x - 130} {side} {x - 146} 0 ")
    low, high = 60 + up, 72 + up
    deck = (f"M{x - 160} 0 L{x - 160} {low} L{x - 84} {low} L{x - 62} {high} L{x + 62} {high} L{x + 84} {low} L{x + 160} {low} L{x + 160} 0 "
            + "".join("L" + arch[1:] for arch in arches) + "Z" + hole)
    halls = boxes(NEAR, (x - 146, 292, 77 + up, 58), (x - 60, 120, 110 + up, 70), (x - 48, 96, 134 + up, 108))
    roofs = (eaves(NEAR, x, 96 + up, 115 + up, 84, 50, 7) + eaves(NEAR, x, 130 + up, 163 + up, 70, 40, 9)
             + "".join(eaves(NEAR, x + s * 108, 74 + up, 89 + up, 62, 40, 6) + box(NEAR, x + s * 108 - 17, 34, 106 + up, 60)
                       + eaves(NEAR, x + s * 108, 98 + up, 132 + up, 36, 2, 8) + circle(NEAR, x + s * 108, 134 + up, 3) for s in (-1, 1))
             + boxes(NEAR, (x - 41, 5, 172 + up, 156), (x + 36, 5, 172 + up, 156)))
    rail = stroke(LIGHT, 2, f"M{x - 160} {low + 1} L{x - 84} {low + 1} L{x - 62} {high + 1} L{x + 62} {high + 1} L{x + 84} {low + 1} L{x + 160} {low + 1}")
    rooms = (windows(x - 45, 126 + up, 9, 1, 10.4, 0, 6, 7, .95, .9) + windows(x - 54, 90 + up, 11, 1, 10.4, 0, 6, 7, .9, .9)
             + windows(x - 138, 70 + up, 6, 1, 10, 0, 6, 6, .9, .9) + windows(x + 82, 70 + up, 6, 1, 10, 0, 6, 6, .9, .9))
    tips = [(x + s * a, h + up) for s in (-1, 1) for a, h in ((84, 104), (70, 140), (46, 81), (170, 81), (72, 107), (144, 107))]
    return (shape(NEAR, deck) + halls + roofs + rail + rooms + by_night(stroke(WARM, 2.5, "".join(arches))) + lamps(tips, 4))


def global_center(x, half=130):
    """New Century Global Center: 500 m long and only 100 m high, a glass front under one long wave of a roof with lifted ends."""
    def roof(u):
        return 78 + 40 * math.exp(-(u / .3) ** 2) + 14 * u ** 4

    def under(a, b, drop):
        return [(x + a * half, 0)] + [(x + (a + (b - a) * i / 10) * half, roof(a + (b - a) * i / 10) - drop) for i in range(11)] + [(x + b * half, 0)]

    wave = [(x + u * half, roof(u)) for u in (i / 20 - 1 for i in range(41))]
    wing = [(x - half - 20, 102)] + wave + [(x + half + 20, 102)]
    body = [(x - half + 8, 0), (x - half, 74)] + wing + [(x + half, 74), (x + half - 8, 0)]
    glass = "".join(f"M{x + u * half:.1f} 16 L{x + u * half:.1f} {roof(u) - 9:.1f} " for u in (i / 13 - 1 for i in range(1, 26)) if abs(u) > .32)
    vault = trace(f"M{x - 40} 0 L{x - 40} 50 Q{x} 152 {x + 40} 50 L{x + 40} 0Z")
    return (poly(MID, *body) + by_day(stroke(FAR, 1.8, glass)) + poly(NEAR, *vault)
            + by_day(stroke(MID, 2, f"M{x - 14} 0 L{x - 14} 92 M{x + 14} 0 L{x + 14} 92 M{x - 38} 54 L{x + 38} 54"))
            + stroke(LIGHT, 4, points([(a, h - 2) for a, h in wing], False))
            + glow(under(-.9, -.36, 9), share=.75, warm=.85, base=30, floor=11, gap=8) + glow(under(.42, .86, 9), share=.7, warm=.85, base=30, floor=11, gap=8)
            + glow(vault, share=.55, warm=0, base=40, gap=10, margin=5))


def twin_towers(x, half=25, apart=68, top=247):
    """Tianfu Twin Towers: two equal 220 m shafts with rounded shoulders and a curved glass petal on each front. At night one picture runs over both."""
    out, show, gold = "", [], []
    for cx in (x, x + apart):
        body = mirror(cx, (21, 0), (24, 70), (half, 140), (24, 200), (21, 228), (16, 241), (8, top))
        petal = trace(f"M{cx - 3} 14 C{cx - 26} 90 {cx - 22} 200 {cx + 2} {top - 3} C{cx + 13} 190 {cx + 12} 90 {cx - 3} 14Z")
        floors = [(a + 3, h, b - a - 6) for h in range(20, top - 8, 9) for a, b in spans(body, h)]
        out += (poly(NEAR, *body) + by_day(strips(MID, 1.8, floors)) + poly(MID, *petal) + beacon(cx, top)
                + by_night(stroke(LIGHT, 2, f"M{cx - 3} 14 C{cx - 26} 90 {cx - 22} 200 {cx + 2} {top - 3}")))
        for h in range(84, top - 8, 9):
            for a, b in spans(body, h):
                for i in range(int((b - a - 6) // 7)):
                    left = (a + b) / 2 + (i - int((b - a - 6) // 7) / 2) * 7 + 1.5
                    band = (h + 24 * math.sin((left - x) / 30)) / 44
                    if band % 1 < .46 and chance("show", left, h) > .1:
                        (gold if int(band) == 3 else show).append((left, h, 4))
    return out + by_night(strips(WINDOW, 5, show) + strips(WARM, 5, gold))


def limb(d, wide=11):
    """An arm or a leg of the panda: one fat round line, in the darkest blue of the day and of the night."""
    return "".join(f(f'<path fill="none" stroke="{color}" stroke-width="{num(wide)}" stroke-linecap="round" stroke-linejoin="round" d="{flip(d)}"/>')
                   for f, color in ((by_day, NEAR), (by_night, WATER)))


def panda(x, edge):
    """"I Am Here": the giant panda climbing the mall, seen from behind. Its pale back lies on the wall, both forepaws hook over the roof
    edge and the head looks over it. One hind leg is drawn up, the other hangs: it climbs."""
    back = trace(f"M{x - 15} {edge - 8} C{x - 21} {edge - 30} {x - 17} {edge - 52} {x} {edge - 52} C{x + 17} {edge - 52} {x + 21} {edge - 30} {x + 15} {edge - 8} "
                 f"C{x + 8} {edge} {x - 8} {edge} {x - 15} {edge - 8}Z")
    arms = limb(f"M{x - 12} {edge - 12} L{x - 21} {edge + 5} M{x + 12} {edge - 12} L{x + 21} {edge + 5}")
    legs = limb(f"M{x - 11} {edge - 42} L{x - 25} {edge - 36} L{x - 27} {edge - 25} M{x + 11} {edge - 45} L{x + 19} {edge - 62}", 12)
    ears = "".join(f(circle(color, x + s * 10, edge + 23, 5.5)) for s in (-1, 1) for f, color in ((by_day, NEAR), (by_night, WATER)))
    # Now and then it pulls itself up a little and sinks back, while its paws keep hold of the edge.
    climb = [(0, 0, 0), (.14, 0, 0), (.3, 0, 9), (.52, 0, 9), (.74, 0, 0), (1, 0, 0)]
    return (live(legs + circle(LIGHT, x, edge + 12, 12.5) + ears + poly(LIGHT, *back), (x - 36, edge + 30, 72, 100), climb, 9)
            + live(arms, (x - 28, edge + 12, 56, 32)))


def ifs(x, roof=110):
    """Chengdu IFS: two flat-topped 247 m glass towers on one long mall. The mall runs on to the right, and the panda climbs over its
    outer top corner (drawn larger than life)."""
    one, two = rect(x, 52, 277, roof), rect(x + 128, 46, 268, roof)
    lines = [(left, h, w) for h in (roof - 14, roof - 28, roof - 42) for left, w in ((x - 4, 60), (x + 122, 56))]
    return (box(MID, x - 8, 246, roof) + by_day(strips(NEAR, 2, lines))
            + facade(NEAR, one, floor=12) + facade(NEAR, two, floor=12)
            + glow(one, share=.6, warm=.06, base=200, top=262) + glow(one, share=.4, warm=.1, base=roof + 8, top=194)
            + glow(two, share=.45, warm=.08, base=roof + 8, top=256, gap=10)
            + lamps(along((x + 4, 274), (x + 48, 274), 11), 3, WINDOW) + lamps(along((x + 132, 265), (x + 170, 265), 12.6), 3, WINDOW)
            + beacon(x + 26, 277) + windows(x - 2, roof - 36, 6, 1, 10, 0, 6, 7, .9, .5) + windows(x + 60, roof - 36, 11, 1, 10, 0, 6, 7, .7, .2)
            + panda(x + 208, roof))


def snow(a, top, b, down=.5):
    """The snow on one peak of an outline: `top` and its two neighbours. It reaches `down` of the larger drop, with a torn lower edge."""
    low = top[1] - down * (top[1] - min(a[1], b[1]))
    left, right = [(top[0] + (p[0] - top[0]) * t, top[1] + (p[1] - top[1]) * t) for p in (a, b) for t in [min(1, (top[1] - low) / (top[1] - p[1]))]]
    edge = [(right[0] + (left[0] - right[0]) * t, h + (top[1] - h) * lift)
            for t, lift in ((.25, .5), (.5, .05), (.75, .5)) for h in [right[1] + (left[1] - right[1]) * t]]
    return poly(LIGHT, left, top, right, *edge)


def chengdu():
    """After the well-known view from the east on a clear day: one long closed row of buildings, a blue ridge behind the whole city and the
    snow range high above it, with Yaomei Feng of Siguniang beside the 339 tower. South is left: the Global Center and the Twin Towers,
    then IFS and the 339 tower. Anshun Bridge on the Jin River closes the right end."""
    # The snow range, level from end to end. Yaomei is the steep, lopsided pyramid with a shoulder, far above the rest.
    crest = [(150, 0), (176, 34), (206, 44), (240, 70), (268, 76), (296, 106), (318, 112), (346, 150), (366, 142), (392, 186), (416, 176), (452, 196), (480, 184), (512, 196), (548, 186),
             (590, 196), (640, 188), (672, 204), (700, 196), (726, 226), (748, 214), (776, 240), (800, 228), (826, 246), (856, 236), (868, 252),
             (884, 264), (900, 292), (914, 302), (926, 328), (936, 342), (946, 334), (956, 312), (972, 298), (986, 272), (1004, 258), (1022, 240),
             (1044, 250), (1066, 232), (1088, 244), (1120, 236), (1148, 250), (1172, 232), (1200, 222), (1230, 196), (1262, 206), (1296, 170),
             (1330, 176), (1358, 140), (1384, 144), (1410, 112), (1436, 116), (1462, 84), (1486, 86), (1510, 56), (1532, 54), (1560, 0)]
    white = {346: .5, 392: .6, 726: .5, 776: .6, 826: .5, 1044: .45, 1148: .6, 1262: .5, 1330: .6}
    caps = "".join(snow(crest[i - 1], top, crest[i + 1], white[top[0]]) for i, top in enumerate(crest) if top[0] in white)
    yaomei = poly(LIGHT, (892, 278), (900, 292), (914, 302), (926, 328), (936, 342), (946, 334), (956, 312), (972, 298), (982, 280),
                  (974, 270), (964, 282), (956, 266), (946, 284), (936, 268), (926, 288), (914, 272), (904, 282))
    rib = poly(FAR, (936, 342), (942, 316), (938, 294), (934, 318))
    # The near ridge: lower, darker and smooth, between the snow and the city. It runs out to the left as a foothill.
    ridge = trace("M200 0 C240 60 270 110 320 128 C400 148 440 150 520 166 C600 182 640 172 720 190 C800 206 850 196 920 184 C1000 172 1060 186 1140 176 "
                  "C1230 164 1290 130 1380 0Z")
    # The city: one pale closed row behind the landmarks, highest in the middle
    town = [(290, 0), (290, 122), (340, 122), (340, 134), (452, 134), (452, 126), (500, 126), (500, 146), (536, 146), (536, 134), (590, 134), (590, 154),
            (622, 154), (622, 140), (664, 140), (664, 160), (736, 160), (736, 174), (770, 174), (770, 158), (830, 158), (830, 148), (872, 148),
            (872, 166), (904, 166), (904, 150), (968, 150), (968, 130), (1060, 130), (1060, 0)]
    return (poly(FAR, *crest) + caps + yaomei + rib + poly(WATER, *ridge) + poly(FAR, *town)
            + windows(742, 164, 2, 2, 10, 12, 4, 5, .7, .3) + windows(596, 144, 2, 2, 10, 12, 4, 5, .7, .3)
            + global_center(392, 120) + twin_towers(566, apart=62) + ifs(676) + panda_tower(1010) + anshun_bridge(1205)
            + trees(NEAR, 165, 264, 50) + trees(NEAR, 1362, 1460, 56, 3)
            + land(8) + water(1045, 1375, 5, [(1097, 50), (1205, 70), (1313, 50)]))
