"""The three stamps that set the style: Mississauga, Vancouver and New York."""
import math

from base import *


def _absolute(cx, base, top, wide, narrow, start, twist, sway, floors):
    """One Absolute World tower: a stack of oval floors, each turned a little further than the one below.

    The sharp end of the ovals winds round the tower, so the shaded side runs up it in an S.
    """
    left, right, ridge = [], [], []
    for i in range(floors + 1):
        t = i / floors
        turn = start + twist * (t * t * (3 - 2 * t))
        half = math.hypot(wide * math.cos(turn), narrow * math.sin(turn))
        x = cx + sway * math.sin(t * math.tau * .8 + .4)
        y = base + (top - base) * t
        left.append((x - half, y))
        right.append((x + half, y))
        ridge.append((x + half * .7 * math.cos(turn), y))

    def smooth(side):
        """A curve along the points: each one bends it, and the midpoints between them lie on it."""
        d = f"L{num(side[0][0])} {num(side[0][1])}"
        for (ax, ay), (bx, by) in zip(side[1:], side[2:] + side[-1:]):
            d += f"Q{num(ax)} {num(ay)} {num((ax + bx) / 2)} {num((ay + by) / 2)}"
        return d

    body = "M" + smooth(left)[1:] + smooth(right[::-1]) + "Z"
    shade = "M" + smooth(ridge)[1:] + smooth(right[::-1]) + "Z"
    lit = dark = ""
    for (lx, y), (rx, _), (mx, _) in list(zip(left, right, ridge))[1:-1]:
        # each balcony bows up as an exact parabola; its shaded part is the same curve from the ridge on
        mid, half, bow = (lx + rx) / 2, (rx - lx) / 2, 2.6
        k = (mx - mid) / half
        lit += f"M{num(lx)} {num(y)}Q{num(mid)} {num(y - 2 * bow)} {num(rx)} {num(y)}"
        dark += f"M{num(mx)} {num(y - bow * (1 - k * k))}Q{num((mx + rx) / 2)} {num(y - bow * (1 - k))} {num(rx)} {num(y)}"
    lx, rx = left[-1][0], right[-1][0]
    roof = f"M{num(lx)} {num(top)}Q{num((lx + rx) / 2)} {num(top - 5)} {num(rx)} {num(top)}z"
    return (path(body, "#5b9ae8") + path(shade, "#1a4c9c")
            + line(lit, WHITE, 3.7, "butt") + line(dark, "#b9d3f2", 3.5, "butt")
            + path(body, "none", HERO) + path(roof, INK, HERO))


def mississauga():
    """Absolute World, the two twisting "Marilyn Monroe" towers."""
    scene = (cloud(47, 82, .75) + cloud(141, 42, .85)
             + skyline([(28, 12, 24), (42, 9, 34), (94, 10, 30), (105, 7, 20), (150, 11, 38), (163, 12, 26)], 152, "#8fbdea"))
    hero = (_absolute(129, 156, 53, 22, 10.5, .35, 3.1, 3, 13) + _absolute(76, 156, 19, 23, 10.5, -.5, 3.8, -4, 17)
            + trees([(33, 9), (47, 11), (63, 8), (78, 10), (95, 11), (111, 8), (126, 10), (143, 11), (158, 9), (172, 10)], 151, "#1d5c3c", "#3b9a6c", HERO))
    stamp("mississauga", "scallop", LAND, "#cfe5fa", scene, hero)


def vancouver():
    """Lions Gate Bridge under the North Shore mountains."""
    green, dark, blue = "#3b9a6c", "#1d5c3c", "#1d63b8"

    def tower(x, top, deck, foot, half, w, ink):
        """Two leaning legs with cross braces, x,top at the middle of its head."""
        at = lambda y: half * (.72 + .28 * (y - top) / (foot - top))
        out = ""
        rows = [top + 5, top + (deck - top) * .5, deck, foot]
        braces = "".join(f"M{num(x - at(a))} {num(a)}L{num(x + at(b))} {num(b)}M{num(x + at(a))} {num(a)}L{num(x - at(b))} {num(b)}"
                         for a, b in zip(rows, rows[1:]))
        out += line(braces, INK, w * .5 + 1.6) + line(braces, green, w * .5)
        for s in (-1, 1):
            a, b = x + s * at(top), x + s * at(foot)
            out += poly([(a - w / 2, top), (a + w / 2, top), (b + w * .65, foot), (b - w * .65, foot)], green, ink)
            out += poly([(a - w * .35, top), (a, top - w * 1.2), (a + w * .35, top)], green, ink)
        out += rect(x - at(top) - w * .7, top + 2, at(top) * 2 + w * 1.4, w * .8, green, ink)
        return out

    scene = (cloud(40, 52, .9) + mountain(176, 60, 118, 128, 230, "#6f9ccc", "#4c7bb0", WHITE, .4)
             + mountain(24, 66, 118, -20, 74, "#6f9ccc", "#4c7bb0", WHITE, .4)
             + mountain(92, 45, 118, 40, 140, "#5c8cc0", "#3c6a9f", WHITE, .42)
             + mountain(122, 49, 118, 84, 176, "#5c8cc0", "#3c6a9f", WHITE, .42)
             + conifers([(x, 118, 13 + (x * 7 % 9)) for x in range(18, 190, 7)], dark)
             + water(117, blue, "#a9cdf5", (9, 20)))
    cable = lambda a, b, sag: f"M{num(a[0])} {num(a[1])}Q{num((a[0] + b[0]) / 2)} {num(sag)} {num(b[0])} {num(b[1])}"
    near, far = (62, 40), (150, 66)
    hang = ""
    for i in range(1, 12):
        t = i / 12
        x = near[0] + (far[0] - near[0]) * t
        y = (1 - t) ** 2 * near[1] + 2 * t * (1 - t) * 128 + t * t * far[1]
        hang += f"M{num(x)} {num(y)}V{num(104 - 7 * t)}"
    hero = (line(hang, WHITE, 1) + line(cable(near, far, 128) + cable((-4, 96), near, 84) + cable(far, (204, 93), 88), INK, 2)
            + tower(150, 66, 97, 121, 8, 4, 1.4)
            + poly([(0, 107), (62, 102.5), (150, 96), (200, 93), (200, 96), (150, 99.5), (62, 108.5), (0, 114)], "#e4eef8", 1.6)
            + tower(62, 40, 105, 134, 15, 6.5, HERO)
            + rect(38, 133, 48, 6, "#9db4cc", 1.6))
    stamp("vancouver", "postage", "#0f4c5c", "#cfe5fa", scene, hero)


def new_york():
    """The Statue of Liberty before the skyline."""
    copper, shade, light = "#6fbfa3", "#3f8f78", "#a5dcc7"
    town, near = "#e58a72", "#c9604c"
    scene = (skyline([(28, 12, 40), (40, 9, 58), (62, 12, 50), (76, 10, 40), (118, 12, 52), (132, 8, 40), (156, 16, 44)], 150, town)
             # Empire State
             + poly([(46, 150), (46, 92), (49, 92), (49, 80), (52, 80), (52, 72), (54.3, 72), (55, 56), (55.7, 72), (58, 72), (58, 80), (61, 80), (61, 92), (64, 92), (64, 150)], near)
             # One World Trade
             + poly([(138, 150), (138, 90), (142, 70), (145.4, 70), (146, 48), (146.6, 70), (150, 70), (154, 90), (154, 150)], near)
             + water(146, "#1d63b8", "#a9cdf5", (6, 14)))
    ray = lambda a, r, w: (104 + r * math.sin(a + w), 61 - r * math.cos(a + w))
    rays = "".join(points([ray(a, 11, -.2), ray(a, 29, 0), ray(a, 11, .2)]) for a in (math.radians(v) for v in range(-78, 79, 26)))
    hero = (
        # robe, its shaded side and its folds
        path("M96 79C86 82 80 92 79 104C77 126 71 148 64 170H147C143 150 137 130 132 114C134 98 131 84 116 79Z", copper, HERO)
        + path("M118 82C130 86 133 98 131.500 114C136 130 141 150 145 170H126C126 142 124 112 112 98Z", shade)
        + line("M88 112C85 134 80 152 75 168M99 114C97 134 94 152 90 168M109 112C110 134 109 152 107 168")
        + line("M117 83C113 97 100 106 80 107M121 93C114 108 100 115 79 117")
        # raised arm in its sleeve, hand and torch
        + path("M98 80C92 74 87 64 83 53L70 55C69 70 71 90 79 106C89 104 97 94 98 80Z", copper, HERO)
        + path("M97 81C92 75 86.500 65 82.500 55L78 55.500C80 70 84 84 90 97C94 93 97 88 97 81Z", shade)
        + poly([(71.5, 52), (69.5, 33), (76, 33), (78, 52)], copper, HERO)
        + path("M69.500 55C66 50 68 45 73.500 45S83 48 82.500 54Z", copper, HERO)
        + path("M72.500 27C65 23 67.500 16 74 10.500C74 16 82 19 77.500 27Z", "#f7c531", HERO)
        + path("M64 27H81.500L78 34H67.500Z", light, HERO)
        # neck, crown and head
        + poly([(98, 72), (110, 72), (113, 83), (95, 83)], shade, HERO)
        + path(rays, light, 1.5)
        + path("M93 58C93 73 98 80 104 80S115 73 115 58Z", copper, HERO)
        + path("M107 60C109 67 108 74 104.500 79C110 78 114 72 114 58Z", shade)
        + path("M91.500 61C92 50 98 47 104 47S116 50 116.500 61Q104 55.500 91.500 61Z", light, HERO)
        + line("M97 65.500h4M107 65.500h4M104 66l-1.500 4.500h2.500M101.500 75h5", INK, 1.2)
        # tablet, held in the other arm
        + poly([(123, 84), (141, 89), (134, 118), (116, 113)], light, HERO)
        + line("M125.500 92l9 2.500M124 98l9 2.500")
        + path("M133 99C138 104 137 115 129 118C122 120 116 117 111 113L114.500 107.500C121 111 126 109 126 103Z", copper, HERO)
    )
    stamp("new-york", "arch", INK, "#fbd0c4", scene, hero)
