import math

from .common import *


def towers(x):
    """The ribbon of towers along the south bank, one quiet mass that steps down to the east. Heights are true to each other:
    Honglou Times Square 313 m, City Plaza 280, Fortune Jinmao 278, State Trade Center 239, Lanzhou Center 229. They stand further off
    than the hill, so they are drawn smaller. Honglou tapers to a slanted top with a mast."""
    honglou = [(x + 52, 0), (x + 52, 128), (x + 69, 128), (x + 73, 212), (x + 86.5, 226), (x + 86.5, 238), (x + 89.5, 238), (x + 89.5, 228),
               (x + 103, 216), (x + 107, 128), (x + 124, 128), (x + 124, 0)]
    behind = [rect(x, 40, 114), mirror(x + 40, (17, 0), (17, 194), (10, 194), (10, 202)), mirror(x + 136, (19, 0), (19, 200)),
              mirror(x + 170, (16, 0), (16, 165), (9, 165), (9, 172)), rect(x + 184, 40, 138)]
    beside = [mirror(x + 244, (15, 0), (15, 165)), rect(x + 222, 12, 126), rect(x + 256, 34, 110), rect(x + 284, 22, 78)]
    mass = lambda blue: ("".join(facade(blue, b, floor=0 if i % 2 == 0 else 12, base=150, sun=0) for i, b in enumerate(behind))
                         + "".join(facade(blue, b, floor=0 if i % 2 else 12, base=70, sun=0) for i, b in enumerate(beside))
                         + facade(blue, honglou, base=150, sun=0))
    # Far by day. At night the far blue is too close to the sky to carry lit windows, so the mass takes the middle one.
    return (by_day(mass(FAR)) + by_night(mass(MID))
            + "".join(glow(b, share=.5, warm=.25, base=146, gap=8, margin=3) for b in behind[1:])
            + "".join(glow(b, share=.45, warm=.25, base=66, gap=8, margin=3) for b in (beside[0], beside[2]))
            + glow(honglou, share=.55, warm=.2, base=134, gap=8, margin=3) + beacon(x + 88, 240))


def baita_shan(x):
    """Baita Shan as it stands behind the whole bridge: steep at the upstream end, the White Pagoda on its top, then a long uneven
    ridge that sinks slowly downstream. Halls with upturned roofs climb the slope under the pagoda, and a pavilion sits on the ridge."""
    hill = [(x - 250, 0), (x - 232, 44), (x - 212, 86), (x - 190, 118), (x - 164, 134), (x - 136, 132), (x - 112, 148), (x - 84, 178), (x - 52, 208),
            (x - 30, 224), (x - 14, 232), (x + 14, 232), (x + 30, 222), (x + 56, 204), (x + 84, 184), (x + 104, 152), (x + 128, 124), (x + 152, 86),
            (x + 178, 50), (x + 204, 0)]
    ridge = [(x, 0), (x + 30, 212), (x + 84, 196), (x + 112, 192), (x + 150, 178), (x + 190, 180), (x + 214, 174), (x + 250, 152), (x + 290, 144),
             (x + 330, 122), (x + 372, 108), (x + 410, 80), (x + 450, 56), (x + 486, 26), (x + 510, 0)]
    sunlit = hill[:11] + [(x - 34, 176), (x - 72, 134), (x - 126, 108), (x - 168, 84), (x - 196, 36), (x - 204, 0)]
    gullies = (f"M{x + 150} 178 L{x + 160} 156 L{x + 152} 138 M{x + 214} 174 L{x + 226} 150 L{x + 218} 134 M{x + 290} 144 L{x + 302} 128 "
               f"M{x + 372} 108 L{x + 380} 92 M{x + 120} 166 L{x + 160} 156 L{x + 196} 160 L{x + 226} 150 L{x + 262} 136 L{x + 302} 128 L{x + 340} 110")
    halls = ((x - 150, 60, 64, 22, 48, 26), (x - 84, 110, 50, 18, 40, 19), (x + 38, 150, 42, 16, 33, 15), (x + 190, 178, 24, 11, 21, 8))  # middle, base, width, height, half roof, ridge
    out = poly(FAR, *ridge) + by_day(stroke(MID, 2.2, gullies)) + poly(MID, *hill) + by_day(poly(FAR, *sunlit))
    out += "".join(box(NEAR, c - w / 2 - 5, w + 10, base, base - 9) + box(NEAR, c - w / 2, w, base + h, base) for c, base, w, h, half, ridge in halls)
    out += by_day("".join(circle(NEAR, a, h, r) for a, h, r in ((x - 196, 52, 12), (x - 182, 60, 10), (x - 118, 104, 11), (x - 128, 98, 9), (x - 6, 146, 10),
                                                         (x + 6, 140, 8), (x - 40, 72, 12), (x - 24, 66, 10))))
    out += "".join(eaves(NEAR, c, base + h - 2, base + h + half * .38, half, ridge, 6) for c, base, w, h, half, ridge in halls)
    out += "".join(windows(c - w / 2 + 6, base + h - 6, int((w - 8) // 10), 1, 10, 0, 5, 7, .9, 1) for c, base, w, h, half, ridge in halls[:3])
    path = [(x - 200, 30), (x - 150, 48), (x - 114, 72), (x - 84, 98), (x - 44, 120), (x, 136), (x + 38, 140), (x + 14, 180), (x - 10, 210)]
    out += lamps([p for a, b in zip(path, path[1:]) for p in along(a, b, 15)[1:]], 3.2)
    return out + lamps([(x + 180, 186), (x + 200, 186)], 3.2) + pagoda(x, 232)


def pagoda(x, base):
    """The White Pagoda, 17 m and drawn three times its size: round base, seven narrowing white tiers with thin rings, green cap, finial."""
    tiers = [(17, 0), (17, 9), (14, 12)]
    for i in range(7):
        half, h = 13 - i * 1.1, 12 + i * 6.4
        tiers += [(half + 3, h), (half + 3, h + 2.4), (half, h + 2.4), (half - .6, h + 6.4)]
    top = 12 + 7 * 6.4
    body = [(x + w, base + 5 + h) for w, h in tiers] + [(x - w, base + 5 + h) for w, h in reversed(tiers)]
    shade = [(x + w, base + 5 + h) for w, h in tiers] + [(x + max(w - 5, 1.5), base + 5 + h) for w, h in reversed(tiers)]
    return (box(NEAR, x - 24, 48, base + 5, base - 2) + poly(LIGHT, *body) + by_day(poly(FAR, *shade))
            + poly(NEAR, *mirror(x, (7.5, base + 5 + top), (4, base + 10 + top), (2.2, base + 17 + top), (1.2, base + 18 + top), (1.2, base + 28 + top)))
            + lamps([(x - 20, base + 8), (x + 20, base + 8)], 4))


def zhongshan_bridge(x, span=84, deck=80, chord=106, rise=48):
    """Zhongshan Bridge of 1909: five equal spans on stone piers. Each has the old straight truss and over it the steel arch of 1954,
    which springs from the deck at the piers, so the bridge is five humps that dip at every pier. No towers and no cables."""
    piers, posts, braces, arches, lit = [], "", "", "", []
    arch = lambda t: deck + rise * 4 * t * (1 - t)
    for i in range(6):
        a = x + i * span
        piers.append(poly(NEAR, *mirror(a, (12, 0), (12, 44), (8, 52), (8, deck))))
        if i == 5:
            break
        p = [a + k * span / 5 for k in range(6)]
        arches += f"M{a} {deck} Q{a + span / 2} {deck + rise * 2} {a + span} {deck} M{p[1]} {chord} L{p[4]} {chord} "
        posts += "".join(f"M{p[k]} {deck} L{p[k]} {arch(k / 5):.1f} " for k in range(1, 5))
        braces += (f"M{p[1]} {chord} L{p[2]} {deck} L{a + span / 2} {chord} L{p[3]} {deck} L{p[4]} {chord} "
                   f"M{p[2]} {chord} L{a + span / 2} {arch(.5)} L{p[3]} {chord} ")
        lit += [(a + span * t, arch(t) + 2) for t in (k / 10 for k in range(1, 10))]
    return ("".join(piers) + by_day("".join(poly(MID, (x + i * span - 8, 52), (x + i * span - 8, deck), (x + i * span - 3, deck), (x + i * span - 3, 52)) for i in range(6)))
            + box(NEAR, x - 16, span * 5 + 32, deck + 5, deck - 2)
            + stroke(NEAR, 3.6, arches) + stroke(NEAR, 2.4, posts) + stroke(NEAR, 1.9, braces)
            + by_day(stroke(LIGHT, 1.8, f"M{x - 16} {deck + 5} L{x + span * 5 + 16} {deck + 5}"))
            + lamps(lit, 3.2) + lamps(along((x - 8, deck + 7), (x + span * 5 + 8, deck + 7), span / 5), 2.6, WINDOW))


def trough(x0, x1, h):
    """The wooden trough that catches the water at the top of a wheel and carries it to the fields, on trestles."""
    legs = "".join(f"M{a - 7} 0 L{a} {h} L{a + 7} 0 M{a - 4} {h * .45} L{a + 4} {h * .45} " for a, _ in along((x0, 0), (x1, 0), 34)[1:])
    return box(NEAR, x0, x1 - x0 + 8, h + 5, h - 2) + stroke(NEAR, 2.6, legs)


def water_wheel(x, hub, r, spokes=20):
    """A Lanzhou water wheel: thin and open, straight spokes from a thick hub, two rings near the rim, paddles around the edge,
    the axle on a heavy pier. No cabins and no A-frame."""
    rays = "".join(f"M{x + 5 * math.cos(t):.1f} {hub + 5 * math.sin(t):.1f} L{x + r * math.cos(t):.1f} {hub + r * math.sin(t):.1f} "
                   for t in (math.tau * i / spokes for i in range(spokes)))
    blades = "".join(f"M{x + (r - 3) * math.cos(t):.1f} {hub + (r - 3) * math.sin(t):.1f} L{x + (r + 7) * math.cos(t + .05):.1f} {hub + (r + 7) * math.sin(t + .05):.1f} "
                     for t in (math.tau * (i + .5) / spokes for i in range(spokes)))
    rim = [(x + (r - 1) * math.cos(t), hub + (r - 1) * math.sin(t)) for t in (math.tau * i / 10 for i in range(-1, 7))]
    # The river runs to the right, so it turns the wheel against the clock.
    turning = ring(NEAR, 3.6, x, hub, r) + ring(NEAR, 2.4, x, hub, r * .8) + stroke(NEAR, 2, rays) + stroke(NEAR, 4.4, blades) + lamps(rim, 3.4)
    return (live(turning, (x - r - 10, hub + r + 10, 2 * r + 20, 2 * r + 20), seconds=r + 5)
            + poly(NEAR, *mirror(x, (r * .27, 0), (r * .17, hub - 8), (9, hub - 8), (9, hub + 5), (5, hub + 9))) + by_day(circle(MID, x, hub, 4))
            + lamps([(x, hub)], 5))


def loess(x, k=1, flip=False):
    """Bare loess mountains: a jagged ridge cut by gullies, in layers. `k` is its size, `flip` turns it round."""
    at = lambda pts: [(x + (300 - a if flip else a) * k, h * k) for a, h in pts]
    line = lambda pts: "M" + " L".join(f"{a:.1f} {h:.1f}" for a, h in at(pts)) + " "
    ridge = [(0, 0), (30, 44), (58, 66), (86, 112), (112, 146), (132, 134), (156, 164), (178, 142), (200, 116), (216, 124), (238, 86), (262, 54), (284, 24), (300, 0)]
    gullies = ([(112, 146), (104, 110), (112, 74), (102, 36)], [(156, 164), (162, 124), (152, 84), (160, 40)], [(216, 124), (210, 88), (220, 52)], [(58, 66), (66, 32)],
               [(76, 96), (104, 110), (136, 100), (162, 124), (196, 96), (226, 102)], [(44, 46), (74, 58), (112, 74), (152, 84), (190, 60), (220, 52), (250, 40)])
    return poly(FAR, *at(ridge)) + by_day(stroke(MID, 2.2, "".join(line(g) for g in gullies)))


def lanzhou():
    return (loess(236, .84) + loess(1084, 1, True) + towers(850)
            + baita_shan(560) + zhongshan_bridge(612) + water_wheel(1178, 66, 47) + trough(1228, 1272, 100) + water_wheel(1078, 50, 33, 16)
            + land(10) + water(190, 1420, 5, [(654, 44), (822, 44), (990, 44), (1078, 28), (1178, 40)]))
