from .common import *


def skin(day, night, draw):
    """One thing in two blues: pale stone or black steel does not follow the depth of the three blues."""
    return by_day(draw(day)) + by_night(draw(night))


def floors(outline, bands, **how):
    """Lit windows in a few groups of floors, (from, to) each, with dark floors between them."""
    return "".join(glow(outline, base=low, top=high, **how) for low, high in bands)


def cn_tower(x):
    """553 m: three legs that flare at the foot, a slim shaft, the main pod at 62%, the small SkyPod at 81%, then the stepped antenna."""
    k = 380 / 553.3
    shaft = [(34, 0), (24, 24), (18, 62), (14.5, 120), (12, 200), (10, 290), (9.5, 330)]
    pod = [(22, 333), (32, 338), (35, 343), (35, 350), (29, 352), (29, 359), (22, 362), (22, 366), (10, 371), (7.5, 375)]
    top = [(5.5, 438), (9, 442), (9, 451), (5.5, 455), (3.6, 460), (3.4, 498), (2.4, 501), (2, 528), (1.2, 530), (1, 553)]
    outline = mirror(x, *((w, h * k) for w, h in shaft + pod + top))
    ring = [(x - 30, 345 * k + 2.5, 60)]
    # The lift on its glass shaft: it waits inside the pod, unseen, and goes down to the foot, behind the train.
    under, foot = 333 * k, 36
    lift = live(by_day(box(LIGHT, x, 5, under + 10, under + 1)) + by_night(box(WINDOW, x - 2, 7, under + 10, under + 1)), (x - 2, under + 10, 7, 9), seconds=22, shown=False,
                window=(x - 2, under, 7, under - foot), path=[(0, 0, 0), (.04, 0, 0), (.36, 0, foot - under - 1), (.46, 0, foot - under - 1), (.78, 0, 0), (1, 0, 0)])
    return (facade(NEAR, outline, floor=0, sun=.36)
            + by_day(strips(LIGHT, 5, ring) + strips(MID, 2.4, [(x - 24, 357 * k + 1, 48)]) + stroke(MID, 2, f"M{x + 2.5} 30 L{x + 2.5} 222"))
            + by_night(strips(WINDOW, 4, ring) + strips(WARM, 2.4, [(x - 24, 357 * k + 1, 48)]))
            + lamps(along((x, 40), (x, 220), 15) + along((x, 262), (x, 296), 17), 3, WINDOW) + lamps([(x - 7, 448 * k), (x + 7, 448 * k)], 3, RED) + beacon(x, 380) + lift)


def rogers_centre(x, s=.8):
    """The stadium: a low drum under a shallow dome of overlapping roof panels, each a small step above the next. s is its size."""
    def d(text):
        nums = [float(n) for n in text.split()]
        return " ".join(f"{x + a * s:.1f} {h * s:.1f}" for a, h in zip(nums[::2], nums[1::2]))
    drum = poly(NEAR, *((x + a * s, h * s) for a, h in ((-105, 0), (-105, 39), (-98, 46), (98, 46), (105, 39), (105, 0))))
    roof = trace(f"M{d('-98 46')} C{d('-82 71 -52 91 -21 96')} L{d('-19 101')} C{d('5 105 30 102 47 93')} L{d('49 88')} C{d('71 78 87 63 98 46')}")
    seams = (f"M{d('-20 97')} C{d('-36 83 -50 65 -55 47')} M{d('48 90')} C{d('36 78 27 62 25 47')} M{d('-59 83')} C{d('-71 72 -78 58 -80 47')} "
             f"M{d('76 73')} C{d('70 65 66 56 65 47')}")
    return (drum + by_day(poly(MID, *roof) + stroke(FAR, 2.4, seams)) + by_night(poly(NEAR, *roof) + stroke(FAR, 2.4, seams))
            + lights([[(x + (-92 + i * 16) * s, 33 * s, 9 * s) for i in range(12)]], 4, .75, .3, MID) + lamps(along((x - 90 * s, 46 * s), (x + 90 * s, 46 * s), 13), 3, WINDOW))


def city_hall(x, s=.84):
    """City Hall: two curved slabs like cupped hands, the short one on the left, around the white council saucer. Glass on the inner sides only."""
    def d(text):
        nums = [float(n) for n in text.split()]
        return " ".join(f"{x + a * s:.1f} {h * s:.1f}" for a, h in zip(nums[::2], nums[1::2]))
    west = trace(f"M{d('-100 0')} L{d('-100 109')} C{d('-84 110 -58 106 -42 96')} L{d('-42 0')}Z")
    east = trace(f"M{d('42 0')} L{d('42 121')} C{d('58 131 84 135 100 134')} L{d('100 0')}Z")
    glass = [rect(x - 80 * s, 38 * s, 101 * s), rect(x + 42 * s, 38 * s, 123 * s)]
    lines = [(x + left * s, h * s, 34 * s) for left, top in ((-78, 98), (44, 120)) for h in range(54, top, 11)]
    saucer = trace(f"M{d('-6 26')} L{d('-6 41')} C{d('-25 42 -35 47 -36 53')} C{d('-20 67 20 67 36 53')} C{d('35 47 25 42 6 41')} L{d('6 26')}Z")
    return (poly(NEAR, *west) + poly(NEAR, *east) + box(NEAR, x - 116 * s, 232 * s, 26 * s)
            + by_day(poly(MID, *((x + a * s, h * s) for a, h in ((-100, 26), (-100, 109), (-82, 109.4), (-82, 26)))) + strips(FAR, 2, lines))
            + poly(LIGHT, *saucer) + "".join(glow(face, share=.8, warm=.3, gap=7, floor=8, w=3.5, tall=3.5, margin=3, base=46 * s) for face in glass))


def banks(x):
    """The bank towers, left to right: a black TD tower, white First Canadian Place with its masts, the tallest TD tower in front of it, Scotia Plaza
    with its stepped top and the notch down its face, and the L Tower's blade."""
    first = rect(x + 32, 48, 205)
    sx, bx = x + 34, x + 40  # Scotia Plaza and the L Tower stand apart from the others, as from the islands
    scotia = [(sx + 116, 0), (sx + 116, 152), (sx + 121, 152), (sx + 121, 166), (sx + 126, 166), (sx + 126, 179), (sx + 131, 179), (sx + 131, 189), (sx + 150, 189), (sx + 150, 174),
              (sx + 155, 174), (sx + 155, 158), (sx + 160, 158), (sx + 160, 0)]
    notch = [(sx + 136, 189), (sx + 136, 132), (sx + 140.5, 120), (sx + 145, 132), (sx + 145, 189)]
    blade = trace(f"M{bx + 200} 0 L{bx + 200} 92 C{bx + 200} 118 {bx + 212} 134 {bx + 232} 141 C{bx + 229} 108 {bx + 228} 50 {bx + 228} 0Z")
    td = [rect(x + 2, 30, 126), rect(x + 76, 40, 153)]
    return (facade(MID, blade, floor=11, sun=0) + skin(FAR, MID, lambda blue: facade(blue, first, floor=8) + boxes(blue, (x + 46, 2.6, 244, 205), (x + 63, 2.6, 230, 205), (x + 37, 38, 210, 205)))
            + by_day(boxes(MID, (x + 32, 3, 205), (x + 77, 3, 205)))
            + poly(MID, *scotia) + poly(FAR, *scotia[:6], (sx + 126, 0)) + skin(NEAR, FAR, lambda blue: poly(blue, *notch) + "".join(poly(blue, *box) for box in td))
            + floors(first, [(138, 200), (66, 118)], share=.75, warm=.05, gap=7, floor=8, w=4, tall=4) + by_night(strips(WINDOW, 4, [(x + 50, 204, 12)])) + beacon(x + 47.3, 244)
            + floors(scotia, [(104, 152), (58, 88)], share=.78, warm=.5, gap=7, floor=10, w=4, tall=4)
            + floors(td[0], [(58, 120)], share=.7, warm=.8, gap=7, floor=10, w=4, tall=4) + floors(td[1], [(100, 148), (56, 82)], share=.75, warm=.8, gap=7, floor=10, w=4, tall=4)
            + glow(blade, share=.5, warm=.4, gap=8, floor=11, w=4, tall=4, base=50, top=130))


def mass(x, *blocks):
    """The towers behind as one outline: (width, height) each, side by side from x."""
    out = [(x, 0)]
    for w, h in blocks:
        out += [(x, h), (x + w, h)]
        x += w
    return out + [(x, 0)]


def toronto():
    """From the islands, across the harbour, as one group: a shoulder of condo slabs in the west, the dome, the tower as the one peak with
    condos around its foot, one quiet mass that climbs steadily to the banks at half its height, and City Hall brought forward to close
    the east end."""
    west = mass(236, (30, 42), (96, 64), (36, 50))
    climb = mass(500, (36, 104), (44, 118), (40, 110), (48, 128), (44, 140), (40, 132), (50, 150), (46, 162), (42, 154), (50, 172), (46, 184))
    east = mass(1062, (8, 146), (10, 157), (3, 178), (10, 157), (8, 146), (20, 120), (38, 108), (22, 150), (48, 118), (40, 84), (56, 70), (50, 78), (20, 52))
    # The towers in front of the mass, with their floors: CityPlace in the west, then the glass towers by the harbour.
    slabs = [rect(256, 30, 90), rect(290, 30, 116), rect(324, 32, 82), rect(688, 32, 146), rect(788, 34, 170), rect(878, 32, 190)]
    quiet = [(rect(536, 44, 118), 40, .3), (rect(668, 44, 140), 60, .2), (rect(752, 50, 150), 70, .2), (rect(840, 50, 172), 80, .2), (rect(1161, 22, 150), 96, .4)]
    return ("".join(poly(FAR, *block) for block in (west, climb, east))
            + "".join(glow(block, share=share, warm=.25, gap=9, floor=13, base=low) for block, low, share in quiet)
            + "".join(facade(MID, slab, floor=11, sun=0) for slab in slabs)
            + "".join(glow(slab, share=.45, warm=.25, gap=8, floor=11, base=28, margin=3) for slab in slabs)
            + by_night(strips(WINDOW, 3, [(x + 3, h - 3, w - 6) for (x, _), (_, h), (x1, _), _ in slabs[3:] for w in [x1 - x]]))
            + banks(946) + rogers_centre(440) + cn_tower(596) + city_hall(1298)
            + trees(NEAR, 24, 112, 46) + trees(NEAR, 1444, 1556, 58, 5) + land(8, 90)
            + water(150, 1436, 4, [(440, 80), (596, 36), (1002, 60), (1298, 80)]))
