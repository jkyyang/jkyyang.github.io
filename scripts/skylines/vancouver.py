from .common import *

K = 330 / 200.9  # Living Shangri-La, 200.9 m, is 330 high


def mountains():
    """The North Shore right behind the towers: one long ridge from end to end with the two Lions (the West Lion on the left and a little
    higher), Hollyburn, Grouse and Seymour, snow on the tops."""
    ridge = [(176, 0), (214, 38), (250, 76), (284, 100), (316, 146), (338, 154), (360, 184), (378, 192), (388, 210), (393, 236), (400, 246), (407, 238),
             (411, 218), (417, 216), (423, 230), (428, 238), (434, 230), (440, 210), (462, 200), (492, 186), (520, 192), (552, 206), (584, 212), (616, 204),
             (650, 190), (690, 184), (730, 192), (770, 200), (800, 196), (1040, 180), (1090, 186), (1130, 196), (1164, 202), (1196, 186), (1230, 162),
             (1272, 132), (1316, 98), (1352, 62), (1386, 28), (1412, 0)]
    shade = [[(316, 146), (338, 154), (350, 170), (346, 124), (330, 96), (320, 118)], [(400, 246), (407, 238), (411, 218), (417, 216), (412, 184), (403, 200)],
             [(428, 238), (434, 230), (440, 210), (462, 200), (474, 140), (450, 164), (436, 192)], [(584, 212), (616, 204), (650, 190), (636, 160), (610, 176), (594, 190)]]
    snow = [[(385, 206), (388, 210), (393, 236), (400, 246), (407, 238), (410, 226), (405, 230), (400, 222), (395, 226), (391, 212)],
            [(420, 224), (423, 230), (428, 238), (434, 230), (437, 220), (432, 224), (428, 218), (424, 223)],
            [(352, 178), (360, 184), (378, 192), (382, 186), (373, 182), (367, 174), (360, 179)],
            [(566, 208), (584, 212), (604, 206), (596, 204), (588, 198), (580, 205), (573, 201)],
            [(1144, 198), (1164, 202), (1182, 193), (1174, 194), (1167, 188), (1159, 195), (1151, 191)], [(754, 197), (770, 200), (786, 198), (778, 195), (771, 197), (766, 191)]]
    return poly(FAR, *ridge) + by_day("".join(poly(MID, *s) for s in shade)) + "".join(poly(LIGHT, *s) for s in snow)


def lions_gate(a, b):
    """Suspension bridge: two slim braced towers, the deck at 55% of their height, one cable curve hung with beads of light."""
    top, deck, mid, side = 111 * K * 1.1, 61 * K * 1.1, (a + b) / 2, 90
    half = (b - a) / 2
    deck_at = lambda x: deck + 10 * (1 - ((x - mid) / (half + side)) ** 2)
    sag = deck_at(mid) + 7
    cable_at = lambda x: (sag + (top - sag) * ((x - mid) / half) ** 2 if a <= x <= b
                          else top - (top - deck_at(x)) * ((a - x) if x < a else (x - b)) / side)
    xs = [a - side + i * (2 * half + 2 * side) / 44 for i in range(45)]
    out = stroke(NEAR, 3, points([(x, cable_at(x)) for x in sorted(xs + [a, b])], False))
    out += stroke(NEAR, 1.5, "".join(f"M{x:.1f} {deck_at(x):.1f} L{x:.1f} {cable_at(x):.1f} " for x in xs[1:-1] if cable_at(x) - deck_at(x) > 6 and min(abs(x - a), abs(x - b)) > 6))
    out += stroke(NEAR, 6, points([(x, deck_at(x)) for x in xs], False)) + by_day(stroke(FAR, 1.5, points([(x, deck_at(x) + 2) for x in xs], False)))
    for x in (a, b):
        out += poly(NEAR, (x - 12, 0), (x - 7, top), (x - 3, top), (x - 6, 0)) + poly(NEAR, (x + 6, 0), (x + 3, top), (x + 7, top), (x + 12, 0))
        out += boxes(NEAR, (x - 7, 14, top + 3, top - 6), (x - 8, 16, 150, 145), (x - 15, 30, 20))
        out += stroke(NEAR, 2, f"M{x - 6} {top - 6} L{x + 7} 150 M{x + 6} {top - 6} L{x - 7} 150 M{x - 7} 145 L{x + 9} {deck + 12} M{x + 7} 145 L{x - 9} {deck + 12}")
        out += by_day(stroke(MID, 1.6, f"M{x - 9.5} 24 L{x - 5.4} {top - 8}"))
    beads = [(x, cable_at(x) + 1) for x in (a - side + 10 + i * 12.5 for i in range(int((2 * half + 2 * side - 20) / 12.5) + 1))]
    return out + lamps(beads, 3.4, WINDOW) + lamps([(x, deck_at(x) + 5) for x in xs[2:-2:4]], 3, WARM) + beacon(a, top + 5) + beacon(b, top + 5)


def canada_place(x):
    """A long pier like a ship's hull with five white tents in a row, lit from within at night."""
    hull = poly(NEAR, (x, 0), (x - 16, 44), (x + 250, 44), (x + 250, 0)) + boxes(NEAR, (x + 6, 232, 58), (x + 180, 60, 70))
    sails, core, folds = "", "", ""
    for i in range(5):
        a, h = x + 34 + i * 38, 126 + (10 if i == 0 else 0)
        tent = f"M{a - 20} 58 C{a - 8} 68 {a - 3} 92 {a} {h} C{a + 3} 92 {a + 8} 68 {a + 20} 58Z"
        sails += poly(LIGHT, *trace(tent)) + box(LIGHT, a - 1, 2, h + 9, h - 4)
        core += poly(WINDOW, *trace(f"M{a - 11} 62 C{a - 5} 70 {a - 2} 86 {a} {h - 22} C{a + 2} 86 {a + 5} 70 {a + 11} 62Z"))
        folds += poly(FAR, *trace(f"M{a + 1} {h - 10} C{a + 3} 92 {a + 8} 68 {a + 20} 58 L{a + 9} 58 C{a + 5} 70 {a + 2} 90 {a + 1} {h - 10}Z"))
    deck = lights([[(x + 2 + i * 13, 37, 7) for i in range(18)]], 5, .7, .3, FAR)
    return hull + sails + by_day(folds) + by_night(core) + deck + lamps(along((x + 2, 50), (x + 240, 50), 14), 3)


def harbour_centre(x):
    """Harbour Centre: a plain office block, a neck, the Lookout disc and an antenna; a glass lift runs up the outside."""
    block = rect(x - 29, 58, 139.6 * K)
    top = tower(NEAR, x, (13, 228), (12, 238), (24, 243), (32, 249), (32, 257), (26, 259), (26, 263), (17, 268), (6, 270), (2.6, 272), (2.6, 284), (1.1, 286), (1.1, 177.1 * K))
    ring = [(x - 29 + i * 8.5, 256, 6.5) for i in range(7)]
    return (facade(NEAR, block, base=60) + top + by_day(strips(FAR, 4, ring) + stroke(FAR, 3, f"M{x + 21} 60 L{x + 21} 226")) + by_night(strips(WARM, 4, ring))
            + glow(block, share=.6, warm=.1, gap=10, w=5, base=64, top=222) + beacon(x, 177.1 * K + 3))


def shangri_la(x):
    """Living Shangri-La: the tallest, a thin glass blade on a triangular plan with a stepped top and no spire."""
    blade = [(x - 28, 0), (x - 28, 330), (x + 4, 330), (x + 4, 316), (x + 17, 316), (x + 17, 298), (x + 28, 298), (x + 28, 0)]
    return (facade(NEAR, blade, base=60) + glow(blade, share=.42, warm=.35, gap=10, w=5, base=64, top=316)
            + by_night(strips(WINDOW, 2.5, [(x - 24, 326, 24)])) + beacon(x - 12, 334))


def skytrain(x0, x1, at, seen, up=22, color=NEAR, car=31):
    """The elevated guideway on single columns, and a short white train with a dark window band. Lifted `up` to clear the train in front.
    The train stops at `at` and is seen from one side to the other of `seen`, between the buildings before it."""
    out = box(color, x0, x1 - x0, 68 + up, 61 + up) + "".join(poly(color, (c - 4, 0), (c - 4, 52 + up), (c - 11, 61 + up), (c + 11, 61 + up), (c + 4, 52 + up), (c + 4, 0))
                                                            for c in range(x0 + 24, x1, 58))
    cars, band, lit_band = "", [], []
    for i in range(3):
        a = at + i * (car + 2)
        l, r = (7 if i == 0 else 0), (7 if i == 2 else 0)
        cars += poly(LIGHT, (a, 68 + up), (a, 83 + up - l), (a + l, 85 + up), (a + car - r, 85 + up), (a + car, 83 + up - r), (a + car, 68 + up))
        band.append((a + 4 + l / 2, 80 + up, car - 8 - (l + r) / 2))
        lit_band += [(a + 4 + l / 2 + j * 8, 80 + up, 6) for j in range(3)]
    train = cars + strips(NEAR, 4, band) + by_day(strips(FAR, 2, [(at, 72 + up, 3 * car + 4)])) + by_night(strips(WINDOW, 4, lit_band))
    stop, window = (at, 85 + up, 3 * car + 4, 17), (seen[0], 85 + up, seen[1] - seen[0], 17)
    return out + live(train, stop, passing(stop, window), 20, window)


def science_world(x):
    """Science World: three quarters of a geodesic ball on a low, wide hall at the water; lights at every joint at night."""
    r, cy = 56, 92
    rows = []
    for j, (lat, n) in enumerate(((-28, 8), (-6, 9), (16, 8), (38, 7), (60, 5), (79, 3))):
        f = math.radians(lat)
        rows.append([(x + r * math.cos(f) * math.sin(math.radians(-90 + 180 * i / (n - 1))), cy + r * math.sin(f)) for i in range(n)])
    rows.append([(x, cy + r)])
    d, facets = "", ""
    for j, (low, high) in enumerate(zip(rows, rows[1:])):
        d += points(low, False)
        for i, p in enumerate(low):
            near = sorted(high, key=lambda q: abs(q[0] - p[0] - .01))[:2]
            d += "".join(points([p, q], False) for q in near)
            if len(near) == 2 and p[0] < x + 10 and chance("facet", j, i) < .5:
                facets += poly(MID, p, *near)
    joints = [p for row in rows for p in row]
    hall = poly(NEAR, (x - 84, 0), (x - 84, 46), (x - 70, 62), (x + 70, 62), (x + 84, 46), (x + 84, 0))
    glass = lights([[(x - 76 + i * 14, 43, 9) for i in range(11)]], 6, .8, .3, FAR)
    return circle(NEAR, x, cy, r) + by_day(facets + stroke(FAR, 1.5, d)) + lamps(joints, 3.6, WINDOW) + hall + glass


def vancouver_house(x):
    """Vancouver House: a narrow foot that grows on one side only, in a smooth curve, into a full rectangle; a honeycomb of balcony boxes."""
    body = trace(f"M{x + 32} 0 L{x + 32} {155 * K} L{x - 32} {155 * K} L{x - 32} 150 C{x - 32} 96 {x + 12} 70 {x + 14} 0Z")
    cells = by_day(stroke(MID, 1.6, "".join(f"M{x - 22 + i * 10} 156 L{x - 22 + i * 10} 250 " for i in range(6))))
    return facade(NEAR, body, base=60, sun=.22) + cells + glow(body, share=.5, warm=.6, gap=10, w=5, base=64)


def skyline(blocks):
    """The one outline of many boxes (x, width, height) standing in front of each other."""
    xs = sorted({x for a, w, _ in blocks for x in (a, a + w)})
    out = [(xs[0], 0)]
    for a, b in zip(xs, xs[1:]):
        h = max([h for x, w, h in blocks if x <= a and b <= x + w], default=0)
        out += [(a, h), (b, h)]
    return out + [(xs[-1], 0)]


def downtown():
    """Everything behind the landmarks as one quiet mass in the middle blue: the slabs of the West End stepping up to the core from behind the sails, so that the bridge stands against the plain mountain, each with
    its small box on the roof, then Paradox and One Wall Centre, and Yaletown falling to False Creek."""
    west = [(540, 26, 84), (566, 30, 100), (596, 26, 92),
            (622, 28, 122), (650, 32, 110), (682, 28, 138), (710, 36, 124), (746, 30, 150), (776, 32, 136)]
    caps = [(a + w / 2 - 5, 10, h + 7) for a, w, h in west[1::2]]
    core = [(808, 96, 206), (904, 66, 220), (1048, 60, 196), (1120, 28, 132), (1148, 30, 110), (1178, 26, 122), (1204, 22, 92)]
    mass = skyline(west + caps + core)
    paradox = [(968, 0), (968, 130), (973, 188 * K), (1004, 188 * K), (1004, 210), (1000, 0)]  # twists a little on its way up
    wall = mirror(1030, (19, 0), (19, 236), (15, 244), (9, 150 * K))
    tall = (paradox, wall)
    return (poly(MID, *mass) + "".join(facade(MID, b, floor=0, sun=0) for b in tall) + glow(mass, share=.16, warm=.3, gap=13, floor=17, base=74)
            + "".join(glow(b, share=.3, warm=.3, gap=10, base=74) for b in tall))


def vancouver():
    # The train runs from behind Vancouver House to behind the ball of Science World, whose edge stands in front of it.
    ball, edge = science_world(1272), (1216, 107, 6, 17)
    return (mountains() + downtown() + skytrain(1100, 1300, 1124, (1090 + 32, 1222))
            + lions_gate(322, 532) + canada_place(550) + harbour_centre(830) + shangri_la(930) + vancouver_house(1090) + ball + live(cut(ball, edge), edge, shown=False)
            + firs(NEAR, (244, 66), (260, 92), (278, 72), (1362, 84), (1376, 62))
            + land(10, 120) + water(170, 850, 4, [(322, 26), (532, 26), (645, 150)]) + water(1150, 1450, 4, [(1272, 90)]))
