import math
import re

from .common import *

TAGS = re.compile(r"<day>.*?</day>|<night>.*?</night>|<[^>]+>")


def together(*drawings):
    """Several facades as one: all bodies, then all sunlit sides, then all floor lines, so that each joins into one path."""
    parts = [TAGS.findall(d) for d in drawings]
    return "".join(p[i] for i in range(max(map(len, parts))) for p in parts if i < len(p))


def rooms(outline, groups, top=None, floor=12, warm=.35, quiet=.12, low=62, gap=8, w=5, tall=5):
    """Lit windows that follow the outline floor by floor, so they turn and slide with the tower. They gather in `groups`, each
    (first floor, last floor, share) counted from the top, and the floors between stay nearly dark."""
    top = top or max(h for _, h in outline)
    sets = {}
    for k in range(int((top - low) / floor)):
        h = top - (floor - tall) / 2 - 1 - k * floor
        share = next((s for first, last, s in groups if first <= k < last), quiet)
        for a, b in spans(outline, h - tall / 2):
            n = int((b - a - 8 + gap - w) // gap)
            sets.setdefault(share, []).append([(round((a + b) / 2 + (i - (n - 1) / 2) * gap - w / 2, 1), round(h, 1), w) for i in range(n)])
    return "".join(lights(rows, tall, share, warm) for share, rows in sets.items())


def absolute(x, height, half, slim, start, turn, lean):
    """Absolute World: one oval floor at every level, turned a little more each time, slowly at the foot and the top and fastest in the middle.
    `start` is the angle of the oval's narrow end to us at the ground, `turn` the whole twist, `lean` how far the hips sway."""
    left, right, n = [], [], 30
    for i in range(n + 1):
        t = i / n
        a = math.radians(start + turn * (t - .5 * math.sin(2 * math.pi * t) / (2 * math.pi)))
        w = math.hypot(half * math.sin(a), slim * math.cos(a)) * (1 - .16 * max(0, t - .9) ** 2 * 100)
        c = x + lean * math.sin(2 * a) * (1 - .4 * t)
        left.append((c - w, height * t))
        right.append((c + w, height * t))
    (a, top), (b, _) = left[-1], right[-1]
    cap = [(a + 4, top + 3), (a + 14, top + 3), (a + 14, top + 8), (b - 14, top + 8), (b - 14, top + 3), (b - 4, top + 3)]
    return left + cap + right[::-1]


def zigzag(x, height, half, sway, other, floors=7, lead=1):
    """M City 1 and 2: the same floor slides to one side and back in groups of floors, in straight lines. `other` is the sway of the right edge."""
    step, n = height / 60 * floors, int(60 / floors)
    knots = [(i * step, lead * (1 if i % 2 else -1)) for i in range(n + 1)] + [(height, 0)]
    left = [(x - half + sway * s, h) for h, s in knots]
    right = [(x + half + other * s, h) for h, s in knots]
    return [(x - half - 5, 0), (x - half - 5, 16), (left[0][0], 16)] + left[1:] + right[:0:-1] + [(right[0][0], 16), (x + half + 5, 16), (x + half + 5, 0)]


def m_three(x, h=376):
    """M3, 260 m: a podium, a slim straight shaft that shifts a little low down and high up, and a crown that slopes and steps to one side."""
    return [(x - 34, 0), (x - 34, 20), (x - 26, 20), (x - 26, 96), (x - 23, 104), (x - 23, 296), (x - 26, 304), (x - 26, h), (x + 2, h - 10),
            (x + 2, h - 26), (x + 23, h - 34), (x + 23, 104), (x + 26, 96), (x + 26, 20), (x + 34, 20), (x + 34, 0)]


def saw_teeth(x, low, high):
    """M3 by day: balconies that climb the shaft as pale diagonals, beside its sunlit edge."""
    return poly(FAR, (x - 26, 20), (x - 26, 96), (x - 23, 104), (x - 23, 296), (x - 26, 304), (x - 26, 376), (x - 16, 372.4), (x - 16, 20)) + by_day(
        stroke(FAR, 3, "".join(f"M{x - 16} {h} L{x + 19} {h + 20} " for h in range(low, high, 24))))


def civic_centre(x):
    """City Hall, built as a farm and seen from the square: the clock tower, the round council chamber, the glass pyramid and the office
    block, all behind the long low front with its broad pediment."""
    t = x - 142
    office = [(x + 30, 0), (x + 30, 150), (x + 42, 150), (x + 42, 160), (x + 100, 160), (x + 100, 150), (x + 112, 150), (x + 112, 0)]
    drum = trace(f"M{x - 104} 0 L{x - 104} 118 Q{x - 62} 132 {x - 20} 118 L{x - 20} 0Z")
    back = (poly(MID, *office) + poly(MID, *drum) + poly(MID, (x - 14, 84), (x + 6, 138), (x + 26, 84))
            + by_day(stroke(FAR, 2, f"M{x - 102} 110 Q{x - 62} 122 {x - 22} 110 M{x - 3} 96 L{x + 6} 122 L{x + 15} 96"))
            + lights([[(x + 59 + c * 10, h, 5) for c in range(5)] for h in range(147, 92, -11)], 5, .6, .3, FAR)
            + lights([[(x - 96 + c * 12, 104, 6) for c in range(6)]], 6, .7, .6, FAR))
    tower = (poly(NEAR, (t - 10, 0), (t - 10, 166), (t - 14, 166), (t - 14, 196), (t - 10, 196), (t, 212), (t + 10, 196), (t + 14, 196), (t + 14, 166), (t + 10, 166), (t + 10, 0))
             + poly(MID, (t - 10, 0), (t - 10, 166), (t - 14, 166), (t - 14, 196), (t - 10, 196), (t - 5, 196), (t - 5, 0))
             + by_day(stroke(MID, 2, "".join(f"M{t - 2} {h} L{t + 7} {h} " for h in range(82, 160, 13))))
             + circle(LIGHT, t, 181, 10) + by_night(circle(WINDOW, t, 181, 10)) + stroke(NEAR, 2.2, f"M{t} 188.5 L{t} 181 L{t + 5.5} 178"))
    front = (poly(NEAR, (x - 124, 0), (x - 124, 60), (x, 92), (x + 124, 60), (x + 124, 0))
             + by_day(stroke(MID, 2.4, f"M{x - 119} 58 L{x} 88.5 L{x + 119} 58"))
             + by_day(box(MID, x - 6, 12, 80, 58)) + lights([[(x - 21 + c * 15, 74, 6) for c in range(3)]], 6, 1, .34)
             + lamps(along((x - 112, 66), (x, 95), 22)[:-1] + along((x, 95), (x + 112, 66), 22), 3.4))
    return back + front + tower


def lighthouse(x):
    """Port Credit: a square white light with leaning sides, a gallery and a small lantern, on the low station at the river mouth."""
    station = (poly(NEAR, (x - 70, 0), (x - 70, 30), (x - 76, 30), (x - 58, 50), (x - 24, 50), (x - 10, 30), (x - 10, 0)) + box(NEAR, x - 48, 10, 60)
               + poly(NEAR, (x + 10, 0), (x + 10, 26), (x + 40, 26), (x + 40, 0)))
    light = (tower(LIGHT, x, (17, 0), (10.5, 108)) + by_day(poly(FAR, (x - 3, 0), (x + 17, 0), (x + 10.5, 108), (x - 2, 108)))
             + tower(NEAR, x, (15.5, 108), (15.5, 113), (8.5, 113), (8.5, 130), (12, 130), (2, 143), (1.2, 145), (1.2, 154))
             + box(LIGHT, x - 5, 10, 127, 117) + boxes(NEAR, (x - 3, 6, 90, 78), (x - 3.5, 7, 54, 40)))
    return station + light + lamps([(x, 122)], 9, WINDOW) + lights([[(x - 62, 24, 6), (x - 48, 24, 6), (x - 34, 24, 6), (x + 18, 18, 6)]], 6, .9, 1)


def airliner(x, h, end):
    """A small airliner, high and level on its way to Pearson. It waits behind a tower at x, passes behind the others and is gone at `end`."""
    at = lambda *pairs: [(x + a, h + b) for a, b in pairs]
    body = trace(f"M{x + 1} {h + 1.6} C{x + 8} {h - .6} {x + 12} {h - 1.5} {x + 18} {h - 1.5} L{x + 38} {h - 1.5} C{x + 42} {h - 1.4} {x + 44} {h - .2} {x + 44} {h + .6} "
                 f"C{x + 43} {h + 2.4} {x + 40} {h + 3} {x + 37} {h + 3} L{x + 1} {h + 3}Z", 4)
    plane = (poly(LIGHT, *body) + poly(LIGHT, *at((0, 11), (4, 11), (11, 3), (3, 2.6))) + box(MID, x + 25, 7, h - 1.4, h - 4)
             + poly(NEAR, *at((17, -3.6), (20, -3.6), (30, .6), (24, .6))) + poly(MID, *at((0, 3.4), (3, 3.4), (8, 1.6), (5, 1.6)))
             + by_day(strips(MID, 1.2, [(x + 13 + i * 3, h + 2.2, 1.6) for i in range(8)])) + by_night(strips(WINDOW, 1.2, [(x + 13, h + 2.2, 23)]))
             + lamps([(x + 17, h - 3.4)], 2.6, RED) + lamps([(x + 2, h + 11)], 2, WINDOW))
    place = (x - 1, h + 13, 46, 18)
    return live(plane, place, [(0, 0, 0), (.6, end - x + 1, 0), (1, end - x + 1, 0)], 40, (place[0], place[1], end - place[0], 18), "linear", behind=True, shown=False)


def mass(*steps):
    """The condo towers behind, as one outline: (left edge, height) of each roof in turn, then the right end."""
    out = [(steps[0][0], 0)]
    for (x, h), (after, _) in zip(steps, steps[1:]):
        out += [(x, h), (after, h)]
    return out + [(steps[-1][0], 0)]


def mississauga():
    """Seen from the south over the trees: one quiet row of condo towers, M3 as the peak left of the middle with M1 and M2 close beside it,
    City Hall in the low stretch, and the two Absolute towers as the right shoulder, in the strongest blue: they are the city's mark. The light at Port Credit closes the left end."""
    behind = mass((322, 84), (352, 122), (392, 150), (440, 138), (486, 162), (530, 178), (572, 198), (612, 150), (668, 124), (694, 108), (712, 136), (760, 150),
                  (816, 104), (866, 124), (900, 150), (966, 132), (994, 208), (1004, 220), (1040, 166), (1066, 140), (1108, 150), (1230, 162), (1304, 126),
                  (1330, 84), (1362, 0))
    crowns = [(1004, 220, 36)]
    m3, m1, m2 = m_three(640), zigzag(736, 288, 22, 4, 4, 6), zigzag(794, 290, 20, -2, 4, 6, -1)
    two, one = absolute(1182, 230, 35, 22, -60, 200, -3), absolute(1266, 256, 37, 21, 8, 209, 4)
    return (airliner(616, 312, WIDTH) + poly(FAR, *behind) + by_night(strips(WINDOW, 3.5, crowns))
            + lights([[(x + c * 10, h - r * 12, 5) for c in range(cols)] for x, h, cols, rows in
                      [(360, 110, 2, 3), (402, 138, 2, 4), (496, 150, 2, 4), (578, 186, 2, 5),
                       (672, 112, 2, 2), (1010, 200, 2, 3), (1040, 152, 2, 4), (1308, 114, 2, 3)]
                      for r in range(rows)], 5, .4, .25)
            + together(facade(MID, m3, floor=0, sun=0), facade(MID, m2, sun=0), facade(MID, m1, sun=0)) + rooms(m2, [(2, 6, .7), (11, 14, .6)], warm=.2)
            + civic_centre(985) + together(facade(NEAR, two, floor=10, top=230), facade(NEAR, one, floor=10, top=256))
            + saw_teeth(640, 30, 310)
            + rooms(m3, [(4, 8, .7), (13, 17, .6), (21, 23, .6)], warm=.15) + rooms(m1, [(1, 4, .7), (8, 12, .6), (16, 18, .5)], warm=.2)
            + rooms(two, [(2, 5, .7), (7, 13, .8), (15, 17, .6)], 230, 10, .24, .18) + rooms(one, [(1, 7, .8), (9, 15, .75), (17, 19, .6)], 256, 10, .24, .18)
            + beacon(614, 378) + beacon(736, 290) + lighthouse(286)
            + trees(NEAR, 344, 1412, 52, 3) + land(8, 110)
            + water(150, 446, 4, [(286, 34)]) + box(NEAR, 202, 128, 8, -3))
