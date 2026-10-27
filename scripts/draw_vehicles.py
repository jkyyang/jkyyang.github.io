"""Draw the trains, the planes and the scenery of the homepage's first screen.

Usage: python3 scripts/draw_vehicles.py
Writes public/art/vehicles/<id>.svg and public/art/scenery/<layer>.svg.

Everything faces right. Trains are 4200 x 130 units, wheels on y=109, about 20 units to the metre, and long enough to
cross an ultra-wide screen; freight trains mix shared cars from STOCK. Planes are 1100 x 260, and private jets fill
about 60% of that. Scenery tiles are 1600 x 200 and repeat without a seam.
Liveries follow the real vehicles, without their logos.
"""
import math
import random
import re
from pathlib import Path

ART = Path(__file__).resolve().parent.parent / "public/art"
WIDTH, RAIL = 4200, 109
INK, GLASS, BAND = "#12161d", "#2f4055", "#1a1f27"


# ---------------------------------------------------------------- SVG helpers

def num(v):
    return f"{v:.1f}".rstrip("0").rstrip(".") if isinstance(v, float) else str(v)


def attrs(extra):
    return "".join(f' {k.replace("_", "-")}="{num(v)}"' for k, v in extra.items())


def rect(x, y, w, h, fill, rx=0, **extra):
    corner = f' rx="{num(rx)}"' if rx else ""
    return f'<rect x="{num(x)}" y="{num(y)}" width="{num(w)}" height="{num(h)}" fill="{fill}"{corner}{attrs(extra)}/>'


def path(d, fill, **extra):
    return f'<path fill="{fill}" d="{d}"{attrs(extra)}/>'


def line(d, color, width=1.0, **extra):
    return f'<path fill="none" stroke="{color}" stroke-width="{num(width)}" d="{d}"{attrs(extra)}/>'


def circle(x, y, r, fill, **extra):
    return f'<circle cx="{num(x)}" cy="{num(y)}" r="{num(r)}" fill="{fill}"{attrs(extra)}/>'


def group(body, **extra):
    return f"<g{attrs(extra)}>{body}</g>"


def at(x, body, y=0):
    return f'<g transform="translate({num(x)} {num(y)})">{body}</g>'


def define(name, body):
    return f'<g id="{name}">{body}</g>'


def use(name, x=0, y=0, **extra):
    return f'<use href="#{name}" x="{num(x)}"' + (f' y="{num(y)}"' if y else "") + f"{attrs(extra)}/>"


def clip(name, shape, inside):
    return f'<clipPath id="{name}"><path d="{shape}"/></clipPath><g clip-path="url(#{name})">{inside}</g>'


def gradient(name, *stops, across=False):
    """Stops are (offset, colour, opacity), from top to bottom or, with `across`, from left to right."""
    run = "" if across else ' x2="0" y2="1"'
    return (f'<linearGradient id="{name}"{run}>'
            + "".join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o, c, a in stops)
            + "</linearGradient>")


def save(folder, name, box, body):
    """Ids get the file's name in front, so several drawings can be inlined in one page."""
    body = re.sub(r'(id="|url\(#|href="#)', rf"\1{name}-", body)
    target = ART / folder / f"{name}.svg"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {box}">{body}</svg>\n')


# ---------------------------------------------------------------- parts shared by the trains

FRAME, METAL, DARK = "#4a5361", "#8d97a5", "#262c36"

SHADE = gradient("shade", (0, "#fff", .5), (.1, "#fff", .14), (.3, "#fff", 0), (.6, "#000", 0), (1, "#000", .24))


def wheel(x, r):
    y = RAIL - r
    return (circle(x, y, r, DARK) + circle(x, y, r - 1, "none", stroke=METAL, stroke_width=1.5)
            + circle(x, y, r * .52, "#3a424f") + circle(x, y, 2.2, METAL))


def bogie(base=52, r=9.2):
    """Two wheels in a side frame, with axle boxes, coil springs, an air spring and a damper. Centred on x=0."""
    a, y = base / 2, RAIL - r
    frame = (f"M{num(-a - 13)} 98v-5q0-2 2-2h{num(a - 3)}l6 4h16l6-4h{num(a - 3)}q2 0 2 2v5h-9l-4-3H{num(a - 9)}"
             f"l-6 5H{num(15 - a)}l-6-5H{num(-a)}l-4 3z")
    box = "".join(rect(s * a - 5, y - 4, 10, 8, "#5f6978", 2) + circle(s * a, y, 2, "#aab3bf")
                  + line(f"M{num(s * a - 8)} 89v6m3.500-6v6m9-6v6m3.500-6v6", "#6d7786", 1.6) for s in (-1, 1))
    return (wheel(-a, r) + wheel(a, r) + path(frame, FRAME) + line(f"M{num(-a - 11)} 91.500h{num(a - 5)}", "#7d8796", .8)
            + rect(-9, 85, 18, 9, "#1c2129", 2) + line("M-9 88h18m-18 3h18", "#434c59", .8)
            + line("M14 88l11 8", METAL, 1.6) + box)


def underframe(x0, x1, seed, low=103):
    """A run of equipment boxes hanging between two bogies."""
    rng, out, x = random.Random(seed), rect(x0 - 40, 88, x1 - x0 + 80, 6, "#171b22"), x0
    while x < x1 - 14:
        w = min(rng.choice((26, 34, 44, 58)), x1 - x)
        h = rng.choice((8, 10, low - 91))
        tone = rng.choice(("#39414d", "#414a57", "#333a45"))
        out += rect(x, 91, w - 3, h, tone, 1.5) + rect(x + 1, 91.5, w - 5, 1, "#606b7a")
        if w > 30:
            out += line(f"M{num(x + 5)} 95h{num(w - 13)}m{num(13 - w)} 2.500h{num(w - 13)}", "#22272f", .9)
        x += w
    return out


GLAZE = gradient("glaze", (0, "#64798f", 1), (.45, "#3a4a5e", 1), (1, "#28333f", 1))


def pane(w, h, rx=2):
    """One window, lighter at the top where it mirrors the sky."""
    return rect(0, 0, w, h, "url(#glaze)", rx) + rect(0, 0, w, 1.1, "#000", opacity=.4)


def sheen(x0, x1, y, h, seed):
    """Slanted reflections at irregular places along a window band, so that no two windows look the same."""
    rng, d, x = random.Random(seed), "", x0 + 14
    while x < x1 - 34:
        w = rng.choice((7, 12, 20))
        d += f"M{x + h // 2} {y}h{w}l{-h // 2} {h}h{-w}z"
        x += rng.choice((38, 64, 96, 130))
    return path(d, "#fff", opacity=.11)


def windows(name, x, y, count, step):
    return "".join(use(name, x + i * step, y) for i in range(count))


def door(x, y, w, h, fill, edge="#000", glass=GLASS):
    """A door leaf: outline, window, handle and a pale step."""
    return (rect(x, y, w, h, fill, 2) + rect(x, y, w, h, "none", 2, stroke=edge, stroke_opacity=.45, stroke_width=.9)
            + rect(x + w * .22, y + 7, w * .56, h * .36, glass, 2.5)
            + path(f"M{num(x + w * .5)} {y + 7}h{num(w * .2)}l{num(-w * .3)} {num(h * .36)}h{num(-w * .14)}z", "#fff", opacity=.18)
            + rect(x + 2, y + h * .62, 1.4, 7, "#fff", opacity=.7) + rect(x, y + h, w, 1.6, "#c9d0d9"))


def seams(xs, y0, y1):
    """Panel joints."""
    return line("".join(f"M{num(x)} {y0}V{y1}" for x in xs), "#000", .7, opacity=.16)


def roof_boxes(boxes, top=23, tone="#9aa3ae"):
    """Low roof equipment: (x, width, height) boxes with a lit upper edge and a few slots."""
    out = ""
    for x, w, h in boxes:
        out += path(f"M{x} {top + 1}l3-{h + 1}h{w - 6}l3 {h + 1}z", tone) + rect(x + 3, top - h, w - 6, .9, "#fff", opacity=.6)
        out += line("".join(f"M{num(x + 8 + i * 5)} {num(top - h + 2)}v{num(h - 2)}" for i in range((w - 14) // 5)),
                    "#3b434f", 1.4, opacity=.55)
    return out


def gangway(x, y0=30, y1=92, w=11):
    """The dark bellows and the coupler between two cars."""
    return (rect(x, y0, w, y1 - y0, "#20252d") + line("".join(f"M{num(x + 2 + i * 2.6)} {y0 + 1}V{y1 - 1}" for i in range(4)),
                                                      "#3c4552", .9) + rect(x - 4, 93, w + 8, 4, "#2b323d", 1))


def grille(x, y, w, h, fill, slat, step=3.0):
    """A louvred intake."""
    slats = "".join(f"M{x + 1.5:.1f} {y + 2 + i * step:.1f}h{w - 3}" for i in range(int((h - 2) / step)))
    return rect(x, y, w, h, fill, 1.5) + line(slats, slat, 1.1) + rect(x, y, w, h, "none", 1.5, stroke="#000",
                                                                      stroke_opacity=.3, stroke_width=.8)


def train(name, loco, cars, loco_width, car_width, gap=11, extra="", order=(0,), top=30, joint="", first=0):
    """Put the locomotive at the right edge and repeat the cars behind it. `order` cycles through `cars`;
    `first=1` leaves out the bellows behind a locomotive that has none."""
    start, pitch = WIDTH - loco_width - 2, car_width + gap
    count = math.ceil(start / pitch)
    defs = SHADE + extra + "".join(define(f"car{i}", car) for i, car in enumerate(cars)) + define("joint", gangway(0, top, w=gap) + joint)
    body = ("".join(use(f"car{order[i % len(order)]}", start - (i + 1) * pitch) for i in range(count))
            + "".join(use("joint", start - i * pitch - gap) for i in range(first, count)))
    save("vehicles", name, f"{WIDTH} 130", f"<defs>{defs}</defs>{body}{at(start, loco)}")


# ---------------------------------------------------------------- Siemens Charger and Venture

CHARGER = 428
# Roof, raked windscreen, then a blunt nose. Brightline has a longer, pointed one.
BLUNT = "M0 92V29q0-6 6-6H352C374 23 389 32 401 50C405 56 413 59 417 65C421 72 422.500 82 422.500 92z"
SHARP = "M0 92V29q0-6 6-6H318C352 23 378 35 400 54C420 66 432 78 432 88C432 98 424 103 410 104H378L372 92z"
# These overshoot the nose, because the body's outline clips them.
SCREEN = path("M350 20H430V57L406 57.500Q396 58 387 53C379 40 366 31 342 27z", INK)
SCREEN_GLASS = (path("M368 27.500C381 32 390 40 398 51L401.500 55 391 53.500C384 43 373 34 358 29.500z", "#46586e")
                + path("M375 31l7 5-4 4-7-5.500z", "#fff", opacity=.28))
LAMP = path("M400 66l12-4h12l-2 16-14 1z", INK) + circle(411, 69.5, 2.6, "#fff") + circle(415.5, 73.5, 1.7, "#ffe9b0")


def charger(paint, shape=BLUNT, roof="#a9b1bb", mask="", skirt="#2b323d"):
    """The locomotive VIA, Ontario Northland, Amtrak and Brightline share. `paint` fills the body, `mask` the cab front."""
    pilot = "" if shape == SHARP else (path("M380 92h43l-3 13q-2 2-6 2h-27z", "#3b434f") + path("M386 101h35l-1 4q-2 2-6 2h-26z", "#7d8794")
                                       + rect(416, 90, 11, 5, "#1c2129", 1.5) + line("M390 92v9m24-9v9", "#1c2129", 1.2))
    tank = (rect(150, 90, 122, 14, "#39414d", 4) + rect(152, 91, 118, 1.2, "#66707e") + rect(168, 95, 36, 6, "#2a303a", 1)
            + line("M214 91v12m30-12v12", "#242a33", 1))
    kit = (roof_boxes([(16, 60, 4), (84, 84, 5), (178, 70, 4), (258, 34, 3)], tone=roof)
           + circle(304, 21, 1.8, "#c94b3a") + rect(312, 19, 14, 3, "#5d6775", 1) + line("M298 23v-7", "#5d6775", 1))
    side = (path("M361 40q8 1 15 8 5 5 6 11l-21 1z", INK) + path("M365 42l6 2-5 16h-5v-10z", "#fff", opacity=.16)
            + door(338, 35, 18, 55, "none", glass=INK) + line("M335 48v36m24-24v24", "#d3d9e0", 1.2)
            + rect(384, 43, 3, 12, "#2a303a", 1))
    body = clip("loco", shape, paint + (mask or SCREEN + SCREEN_GLASS + LAMP) + seams((60, 150, 212, 286, 332), 34, 90) + rect(0, 23, 440, 70, "url(#shade)")
                + line("M0 33.500H336", "#000", .8, opacity=.25))
    return (underframe(24, 60, 3) + tank + at(88, bogie(56, 10.4)) + at(330, bogie(56, 10.4)) + pilot + kit
            + rect(6, 91, 364, 3, skirt) + body + side)


VENTURE = 520


def venture(paint, band=BAND, leaf="none", roof="#8d96a2", edge="#000", doors=(14, 484), panes=None):
    """A single-level Siemens coach with a continuous window band. `paint` fills the body."""
    shape = "M0 92V30q0-7 7-7H513q7 0 7 7V92z"
    panes = panes or [74 + i * 38 for i in range(10)]
    return (underframe(126, 394, 7) + at(80, use("bogie")) + at(440, use("bogie"))
            + roof_boxes([(40, 96, 4), (212, 96, 3), (384, 96, 4)], tone=roof)
            + clip("coach", shape, paint + (rect(0, 45, 520, 27, band) if band else "")
                   + "".join(use("pane", x, 49) for x in panes) + sheen(0, 520, 45, 27, 5)
                   + "".join(door(x, 40, 22, 48, leaf, edge) for x in doors)
                   + seams((44, 152, 260, 368, 476), 36, 90) + rect(0, 23, 520, 70, "url(#shade)")
                   + line("M0 34.500H520", "#000", .8, opacity=.22) + rect(0, 89, 520, 3, "#2b323d")))


VENTURE_PARTS = GLAZE + define("bogie", bogie()) + define("pane", pane(30, 19))


# VIA Rail: silver cab, charcoal body, black window band under a yellow one, and a yellow arch around the black front.
VIA, COAL, SILVER = "#fdc12a", "#484e58", "#b9bfc7"
via_front = (path("M326 20H430V67L400 66C391 60 384 50 374 42C360 32 346 28 326 27z", VIA)
             + path("M350 20H430V95H424Q414 90 411 66C400 60 392 54 386 47C376 35 364 29 342 26z", INK) + SCREEN_GLASS + LAMP)
train("via",
      charger(rect(0, 23, 432, 70, SILVER) + path("M0 23H318L270 92H0z", COAL) + path("M0 23H318L311 34H0z", "#6d757f")
              + path("M0 23H22L70 92H0z", SILVER) + grille(96, 41, 20, 30, "#3a414a", "#6c7580")
              + grille(124, 41, 38, 36, "#3a414a", "#6c7580") + line("M124 41l38 36m0-36l-38 36", COAL, 2.4)
              + grille(232, 41, 22, 30, "#3a414a", "#6c7580"), mask=via_front),
      [venture(rect(0, 23, 520, 70, SILVER) + rect(0, 23, 520, 12, "#8b939d") + rect(0, 35, 520, 10, VIA)
               + path("M0 72H190l-22 20H0z", COAL) + rect(0, 84, 520, 8, COAL), leaf=SILVER)],
      CHARGER, VENTURE, extra=VENTURE_PARTS)

# Ontario Northland's Northlander: warm yellow with stepped navy panels, and a door in the middle of each coach.
NORTH, NAVY = "#f3a32c", "#17223c"
train("northlander",
      charger(rect(0, 23, 432, 70, NORTH) + path("M0 38H262v14h-10l-34 32H432v9H0z", NAVY)
              + path("M0 84V74H206l-18 10z", NORTH) + grille(66, 40, 24, 22, "#24304c", "#46547a")
              + line("M112 38 82 74", "#2c3a5c", 1.5) + rect(0, 23, 352, 3, "#f9c063"), roof="#b4bac2"),
      [venture(rect(0, 23, 520, 70, NORTH) + rect(0, 23, 520, 11, "#c5cbd3")
               + path("M0 40H252L226 78H0zM304 40H520V78H278z", NAVY) + rect(0, 85, 520, 8, NAVY), band="", leaf=NORTH,
               doors=(254,), panes=[14 + i * 38 for i in range(6)] + [310 + i * 38 for i in range(5)])],
      CHARGER, VENTURE, extra=VENTURE_PARTS)

# Brightline: a yellow locomotive with a black cap over its pointed nose; pale coaches with one dark glass band.
YELLOW = "#ffe01b"
bright_cap = (path("M300 23H322C354 23 379 35 401 54C420 66 432 78 432 88L430 96 406 94C402 76 388 57 366 43C346 32 322 29 300 23z", "#1b1e24")
              + path("M362 34C382 42 396 53 408 65l-10-1C388 53 374 44 356 38z", "#46586e")
              + path("M376 41l6 4-4 2-7-4z", "#fff", opacity=.3)
              + line("M414 67l8 24m-1-19l6 20m1-12l2 12m-22-28l6 26", YELLOW, 1.8, opacity=.9)
              + line("M322 25.500l12 4m-2-5l14 6m0-5l10 5", YELLOW, 1.3, opacity=.9))
train("brightline",
      charger(rect(0, 23, 440, 82, "#f2f4f6") + path("M34 23H262L330 92H92z", YELLOW) + path("M196 23h13l68 69h-13z", "#f2f4f6")
              + path("M0 64l58 28H0z", "#a5acb5") + path("M330 92l14-8h100v22H330z", "#c0c6cd") + rect(0, 23, 316, 10, "#c0c6cd")
              + grille(72, 40, 22, 30, "#d8bb00", "#8f7c00") + grille(100, 40, 36, 38, "#d8bb00", "#8f7c00")
              + line("M100 40l36 38m0-38l-36 38", "#f0d300", 2.2) + grille(228, 40, 22, 30, "#d8bb00", "#8f7c00"),
              SHARP, roof="#a7aeb7", mask=bright_cap),
      [venture(rect(0, 23, 520, 70, "#f2f4f6") + rect(0, 23, 520, 12, "#b3bac2") + rect(0, 82, 520, 10, "#c0c6cd")
               + rect(0, 72, 520, 2, YELLOW), band="#1f2329", leaf="#353b44")],
      CHARGER + 8, VENTURE, extra=VENTURE_PARTS)

# Amtrak: a blue-nosed Charger with red and white bands, and silver coaches with a blue window band.
BLUE, RED = "#12457a", "#c8202f"
train("amtrak",
      charger(rect(0, 23, 432, 70, "#ccd2d9") + path("M0 23H340L432 23V92H246C214 92 206 66 176 60H0z", BLUE)
              + path("M0 60H176C206 66 214 92 246 92h-14C204 92 200 73 174 68H0z", "#fff")
              + path("M0 68H174C200 73 204 92 232 92h-16C196 92 192 79 170 75H0z", RED)
              + grille(60, 38, 34, 18, "#1a3a60", "#4a6f98") + grille(104, 38, 20, 18, "#1a3a60", "#4a6f98")
              + grille(224, 40, 20, 24, "#1a3a60", "#4a6f98"), roof="#9aa3ae"),
      [venture(rect(0, 23, 520, 70, "#ccd2d9") + rect(0, 23, 520, 11, "#aab2bc") + rect(0, 42, 520, 31, BLUE)
               + rect(0, 73, 520, 2.5, "#fff") + rect(0, 75.5, 520, 5, RED), band="#0e2c50", leaf="#b9c0c9")],
      CHARGER, VENTURE, extra=VENTURE_PARTS)

# ---------------------------------------------------------------- the other trains

# GO Transit: two-level coaches led by a cab car. Newer cars wear two bright greens, older ones a dark green.
GO_TOP, LIME, PINE, SNOW = "#569440", "#79bc2b", "#0b7050", "#f5f7f6"
DECKS = "M0 90V35L46 14q2-1 5-1H467q3 0 5 1L518 35V90H404L391 101H127L114 90z"
CAB = "M0 90V35L46 14q2-1 5-1H452C478 13 492 21 500 36L513 72q2 5 2 12V94H400L391 101H127L114 90z"


def bilevel(paint, leaf, shape=DECKS, front=False):
    under = (rect(20, 88, 478, 6, "#171b22") + at(66, use("bogie")) + at(452, use("bogie")) + rect(130, 100, 258, 4, "#2b323d", 1)
             + roof_boxes([(92, 70, 3), (222, 74, 2), (356, 70, 3)], 13, "#b8bfc7"))
    ends = [18, 44] + ([] if front else [452, 478])
    doors = "".join(rect(x, 60, 32, 38, leaf, 2) + rect(x, 60, 32, 38, "none", 2, stroke="#000", stroke_opacity=.4, stroke_width=.9)
                    + line(f"M{x + 16} 60v38", "#000", .9, opacity=.5) + rect(x + 4, 65, 9, 18, "url(#glaze)", 2)
                    + rect(x + 19, 65, 9, 18, "url(#glaze)", 2) for x in (118, 368))
    body = clip("cab" if front else "decks" + leaf[1:], shape,
                paint + line("M0 34L46 14H452L500 14", "#eef1f3", 7)
                + seams((92, 160, 259, 358, 426), 18, 100) + rect(0, 13, 518, 90, "url(#shade)"))
    return (under + body + windows("small", 93, 23, 12, 28) + windows("small", 163, 71, 7, 28)
            + "".join(use("small", x, 48) for x in ends) + sheen(92, 424, 23, 15, 11) + doors)


go_new = (rect(0, 0, 520, 104, SNOW) + path("M0 33L44 12H474L518 33V42L488 45H30L0 42z", GO_TOP) + rect(0, 66, 520, 36, LIME)
          + rect(0, 87, 520, 16, "#3a424d"))
go_old = (rect(0, 0, 520, 104, SNOW) + path("M16 40L58 18H460L502 40V44H16z", PINE)
          + path("M14 66H504V84H402L388 96H130L116 84H14z", PINE))
go_cab = (rect(0, 0, 520, 104, SNOW) + path("M0 33L44 12H404C432 20 438 45 404 45H30L0 42z", GO_TOP)
          + path("M0 66H412C428 66 430 90 436 104H0z", LIME) + path("M0 87H456L470 104H0z", "#3a424d"))
go_front = (path("M480 18C490 22 496 28 500 36L509 60Q500 63 495 59L486 34Q481 24 472 18z", INK)
            + path("M489 27l5 5 9 24-4 1-9-23z", "#52657b") + path("M464 33q9 1 11 8l3 14h-14z", INK) + path("M467 35l4 1-3 18h-3z", "#fff", opacity=.2)
            + door(438, 34, 16, 52, SNOW) + rect(494, 46, 3, 11, "#2a303a", 1)
            + path("M500 66l9-1 4 10-8 1z", INK) + circle(507, 70.5, 2.4, "#fff") + circle(509, 74, 1.4, "#ffe9b0")
            + path("M488 91h27l-2 13q-2 3-6 3h-17z", "#2b323d") + path("M490 101h23l-1 3q-2 3-6 3h-16z", "#6d7785")
            + rect(508, 90, 9, 5, "#1c2129", 1.5) + rect(470, 9, 12, 4, "#5d6775", 1.5))
train("go", bilevel(go_cab, LIME, CAB, True) + go_front, [bilevel(go_new, LIME), bilevel(go_old, PINE)], 517, 518,
      extra=GLAZE + define("bogie", bogie()) + define("small", pane(23, 15)), order=(0, 1, 0), top=38)

# Amtrak's NextGen Acela: long white nose, teal-blue roof, blue lower band that breaks up into dots, red sill.
SKY, DEEP, ACELA_RED = "#2f6f97", "#254a78", "#c02a30"
acela_shape = "M0 90V32q0-8 8-8H262C312 24 350 35 380 53C402 60 430 66 433 80C435 92 428 99 412 100H352Q340 90 326 90z"
rng = random.Random(4)
dots = "".join(circle(64 + d * d * 86 + rng.random() * 4, 63 + rng.random() * 26, 2.1 - d * 1.5, DEEP)
               for d in (rng.random() for _ in range(130)))
acela_power = (
    rect(10, 88, 330, 6, "#171b22") + underframe(158, 236, 5) + at(106, use("bogie")) + at(286, use("bogie"))
    + path("M60 24l6-5h44l6 5zM150 24l4-3h26l4 3z", "#566a7c") + line("M70 18h34l-24-5h30m-6-2h16", "#39434f", 1.6)
    + clip("nose", acela_shape,
           rect(0, 20, 440, 84, "#f6f8fa") + rect(0, 62, 66, 30, DEEP) + dots
           + path("M0 20H270C316 20 356 34 384 54L366 62C352 46 338 44 316 44L0 43z", SKY)
           + path("M316 24C346 29 366 41 383 54L366 60C352 44 334 35 306 31z", INK)
           + path("M330 30c18 5 32 14 43 24l-7 2c-12-13-26-20-42-24z", "#46586e") + path("M345 36l8 5-5 4-9-6z", "#fff", opacity=.28)
           + rect(0, 84, 326, 8, ACELA_RED) + path("M326 92q16 0 26 8h80l2-6-20 2h-54q-10-12-34-12z", "#5b6470")
           + path("M402 62q20 5 28 12 4 8 1 18", "none", stroke="#c3cad2", stroke_width=1.2)
           + seams((52, 118, 196, 262), 44, 84) + rect(0, 24, 440, 78, "url(#shade)"))
    + path("M140 27h112l6 11H140z", "#24566f") + line("M150 27v11m12-11v11m12-11v11m12-11v11m12-11v11m12-11v11m12-11v11m12-11v11m12-11v11",
                                                       "#7fa9c2", 1.1, opacity=.7)
    + path("M318 46q14 0 20 8 3 5 2 10l-22-2q-3-8 0-16z", INK) + path("M322 48l6 1-4 13h-4z", "#fff", opacity=.16)
    + door(294, 45, 17, 42, "#f6f8fa") + path("M388 63q14 0 21 7-8 5-19 3-6-2-2-10z", INK) + circle(398, 68, 3, "#fff"))
acela_coach = (
    rect(-4, 86, 376, 6, "#171b22")
    + clip("acoach", "M0 88V32q0-8 6-8H362q6 0 6 8V88H346L332 101H36L22 88z",
           rect(0, 20, 372, 84, "#f6f8fa") + rect(0, 20, 372, 24, SKY) + rect(0, 66, 372, 24, DEEP) + rect(0, 86, 372, 18, "#a5262c")
           + rect(0, 86, 372, 2, ACELA_RED) + path("M0 44h15l-9 42H0zM368 44h-15l9 42h6z", "#f6f8fa")
           + seams((40, 330), 26, 88) + rect(0, 24, 372, 80, "url(#shade)"))
    + windows("slim", 58, 47, 12, 21.5) + sheen(56, 314, 47, 17, 8) + door(20, 45, 17, 42, "#eef1f4") + rect(332, 45, 4, 42, ACELA_RED)
    + roof_boxes([(70, 90, 2), (210, 90, 2)], 24, "#6f93aa"))
# Its coaches share a bogie at each joint.
train("acela", acela_power, [acela_coach], 435, 368, gap=12, joint=at(6, use("bogie")),
      extra=GLAZE + define("bogie", bogie()) + define("slim", pane(16, 17)), top=30)

# TTC Flexity streetcars: five low modules, red over white, a pantograph on the wire. They arrive in bunches.
TTC, MIST = "#d3202b", "#e9edf0"


def streetcar():
    front = "M0 25H112C136 25 144 30 147 44L155 78V94q0 7-8 7H0z"
    paint = (lambda w: rect(0, 25, w, 76, MIST) + rect(0, 34, w, 2, TTC) + rect(0, 36, w, 7, "#cdd4da")
             + rect(0, 83, w, 18, TTC) + rect(0, 25, w, 76, "url(#shade)"))
    def glass(x, w):
        n = round(w / 28)
        return rect(x, 43, w, 31, "#1b2129") + "".join(rect(x + 2 + i * (w - 2) / n, 45, (w - 2) / n - 2, 27, "url(#glaze)", 1.5)
                                                       for i in range(n))

    leaves = (lambda x, n: rect(x, 41, 17 * n + 1, 60, "#1b2129", 1) + "".join(
        rect(x + 2 + i * 17, 44, 14, 53, "url(#glaze)", 1.5) + rect(x + 2 + i * 17, 88, 14, 9, TTC) for i in range(n)))
    truck = (lambda x: rect(x - 32, 92, 64, 9, "#2b323d", 3) + "".join(wheel(x + d, 6.8) for d in (-19, 19))
             + rect(x - 34, 84, 68, 13, TTC, 2) + rect(x - 34, 84, 68, 1, "#fff", opacity=.35))
    cab = (clip("tcab", front,
                paint(156) + glass(0, 116) + path("M108 43h10L124 74h-16z", MIST)
                + path("M88 20h72v24l-26-1q-6-7-30-8z", TTC) + path("M118 43L148 44 156 76H125z", "#1b2129")
                + path("M126 46h14l8 27h-15z", "#52657b") + path("M131 46h6l6 27h-7z", "#fff", opacity=.2)
                + path("M124 74h36v13h-33z", TTC) + path("M127 87h33v9h-31z", "#fff") + path("M96 104l24-22h8v14h32v9z", TTC))
           + leaves(84, 1) + truck(44) + path("M140 78h8l1 5h-8z", INK) + circle(145, 80.5, 1.8, "#fff")
           + line("M126 47l6-4 5 3", "#2a303a", 1.3))
    mid = paint(104) + glass(0, 104) + leaves(34, 2) + rect(0, 25, 3, 76, TTC) + rect(101, 25, 3, 76, TTC)
    centre = paint(116) + glass(0, 116) + truck(58) + rect(0, 25, 3, 76, TTC) + rect(113, 25, 3, 76, TTC)
    kit = "".join(path(f"M{x} 26l3-7h{w}l3 7z", "#c7ced6") + rect(x + 3, 19, w, 1, "#fff") + line(f"M{x + 10} 22h{w - 14}", "#8d97a5", 1)
                  for x, w in ((26, 62), (182, 56), (400, 50), (520, 54)))
    pan = (line("M330 25l-26-9 34-7", "#39434f", 2) + line("M322 9h30m-26 0l-4-1.500m30 1.500l4-1.500", INK, 1.8) + rect(318, 22, 26, 4, "#5d6775", 1))
    joint = "".join(rect(x, 27, 8, 72, "#20252d") + line(f"M{x + 2.5} 28v70m3-70v70", "#3c4552", .9) for x in (156, 268, 392, 504))
    ends = f'<g transform="matrix(-1 0 0 1 156 0)">{use("tcabin")}</g>' + use("tcabin", 512)
    return kit + pan + joint + ends + at(164, mid) + at(276, centre) + at(400, mid), define("tcabin", cab)


car, cabin = streetcar()
save("vehicles", "ttc", f"{WIDTH} 130", f"<defs>{SHADE}{GLAZE}{cabin}{define('car', car)}</defs>" + rect(0, 6, WIDTH, 1.8, "#2b323d")
     + "".join(use("car", WIDTH - 670 - x) for x in (0, 742, 1484, 2420, 3162, 3904)))

# Rocky Mountaineer: navy and gold, a freight-style locomotive and coaches with a glass-domed upper deck.
ROYAL, GOLD, BRONZE = "#17305f", "#c9a356", "#7a6750"
hood = "M14 80V30q0-3 3-3H252V80z"
rocky_loco = (
    rect(-16, 90, 22, 5, "#1c2129", 1) + rect(8, 82, 352, 7, "#171b22") + rect(118, 88, 112, 15, "#333b47", 6) + rect(122, 89, 104, 1.4, "#66707e") + rect(126, 84, 70, 5, "#454e5b", 2)
    + at(74, bogie(54, 10.2)) + at(282, bogie(54, 10.2))
    + "".join(path(f"M{x} 27l2-4h{w}l2 4z", BRONZE) + rect(x + 2, 22.5, w, 1, "#c4b295") for x, w in ((22, 26), (54, 26), (86, 26), (138, 20), (176, 56)))
    + clip("hood", hood, rect(0, 20, 260, 70, ROYAL) + rect(0, 20, 260, 16, BRONZE) + path("M0 36H260v5C170 40 90 48 0 74z", "#fff")
           + path("M0 78C90 78 150 60 260 52v7C160 66 110 82 60 82H0z", "#fff") + path("M96 82C150 76 200 66 260 62v4C200 72 160 78 130 82z", GOLD)
           + rect(0, 27, 260, 55, "url(#shade)"))
    + grille(20, 28, 74, 10, "#2c2a28", "#5a5147", 2.6) + grille(124, 28, 40, 9, "#2c2a28", "#5a5147", 2.6)
    + line("M44 48v28m24-32v32m24-32v32m24-34v34m24-34v34m24-34v34m24-34v34m24-34v34", "#000", .8, opacity=.28)
    + clip("nose", "M250 80V24q0-7 6-7h38q5 0 8 5l10 18h32q9 1 9 10v30z",
           rect(240, 10, 130, 80, ROYAL) + path("M240 10h74v34H240z", "#f2f4f6") + path("M250 70C290 48 320 56 352 74 320 62 290 62 250 80z", "#fff")
           + path("M250 80C290 62 320 62 346 74 320 67 290 70 262 82H250z", GOLD) + rect(240, 17, 120, 64, "url(#shade)"))
    + rect(258, 23, 17, 16, INK, 2) + rect(278, 23, 16, 16, INK, 2) + path("M262 23h6l-6 16h-4v-8zM283 23h5l-6 16h-4v-6z", "#fff", opacity=.2)
    + path("M298 23l4 1 8 15h-9z", INK) + rect(254, 40, 46, 1.2, "#000", opacity=.25)
    + line("M264 17v-4m-3 0h8m22 4v-3h5", "#6b5a3f", 1.6) + path("M300 18l2-5h5l2 5z", GOLD)
    + rect(4, 78, 360, 3, "#f2f4f6") + rect(4, 81, 360, 5, ROYAL)
    + line("M8 78V58H14M30 78V60m28 18V60m28 18V60m28 18V60m28 18V60m28 18V60m28 18V60m28 18V60M30 60H226", GOLD, 1.3)
    + line("M362 78V56q0-3-4-3h-4m-2 25V60", GOLD, 1.6)
    + path("M340 81h20v18h-20z", ROYAL) + line("M342 87h16m-16 6h16m-16 6h16", "#c9d0d9", 1.4)
    + path("M352 86h14l5 19q0 2-3 2h-22z", "#1d2c4d") + rect(362, 88, 11, 5, "#1c2129", 1.5)
    + rect(349, 46, 6, 13, INK, 2) + circle(353, 49.5, 2.2, "#fff") + circle(353, 55.5, 2.2, "#ffe9b0"))
dome = "M0 92V30C0 14 10 7 26 7H494C510 7 520 14 520 30V92z"
rocky_coach = (
    underframe(126, 394, 9) + at(80, use("bogie")) + at(440, use("bogie")) + roof_boxes([(196, 128, 2)], 7, "#dfe4ea")
    + clip("upper", dome, rect(0, 0, 520, 94, ROYAL) + rect(0, 0, 520, 12, "#eef1f4") + rect(0, 47, 520, 4, "#f2f4f6")
           + rect(0, 51, 520, 1.6, GOLD) + path("M0 91C120 91 180 75 300 75S460 86 520 74V79C460 91 400 80 300 80S140 93 0 93z", "#f2f4f6")
           + path("M0 93C140 95 180 82 300 82S460 93 520 81V83.500C460 95 400 84.500 300 84.500S140 97 0 95z", GOLD)
           + seams((130, 260, 390), 52, 90) + rect(0, 7, 520, 86, "url(#shade)"))
    + windows("dome", 36, 10, 10, 45.2) + windows("low", 62, 56, 11, 36.6) + sheen(36, 484, 10, 34, 3)
    + door(14, 50, 20, 38, ROYAL, GOLD) + door(486, 50, 20, 38, ROYAL, GOLD) + rect(0, 89, 520, 3, "#2b323d"))
# A dome window: glass curving into the roof, a thin rail, and the seats' shade behind the lower pane.
dome_pane = (path("M0 8q1-8 9-8h23q8 0 9 8v26H0z", "#7fa6c4") + path("M0 8q1-8 9-8h23q8 0 9 8v4H0z", "#b9d3e4")
             + rect(0, 25, 41, 9, "#456583") + rect(0, 11.5, 41, 1.3, ROYAL) + line("M20.500 0V11", ROYAL, 1.2)
             + "".join(path(f"M{x} 34v-6q0-3 3-3h2q3 0 3 3v6z", "#2c4866") for x in (4, 16, 28)))
train("rocky", rocky_loco, [rocky_coach], 372, 520,
      extra=GLAZE + define("bogie", bogie()) + define("low", pane(26, 14)) + define("dome", dome_pane), top=36, first=1)

# ---------------------------------------------------------------- freight trains

# Round tanks: light catches the shoulder, the belly is dark, and the ballast throws a little back.
BARREL = gradient("barrel", (0, "#000", .12), (.1, "#fff", .12), (.19, "#fff", .5), (.24, "#fff", .46), (.36, "#fff", .12), (.54, "#000", 0), (.86, "#000", .36), (1, "#000", .18))


def freight_truck():
    """A three-piece truck: cast side frame with two openings, roller bearings and a nest of springs. Centred on x=0."""
    frame = "M-27 96q0-4 4-4h7l8-5H8l8 5h7q4 0 4 4v5h-8l-4-3-6 8q-1 1.500-3 1.500H-6q-2 0-3-1.500l-6-8-4 3h-8z"
    return (wheel(-18, 9.1) + wheel(18, 9.1) + path(frame, "#4b4a4c") + path("M-14 95l6-3v9zM14 95l-6-3v9z", "#1b1d22")
            + line("M-15 91.500l8-4.500H7l8 4.500", "#85858a", .9) + rect(-6, 89, 12, 6, "#5f5d5e", 1) + rect(-6, 95, 12, 9, "#1b1d22")
            + line("M-5.500 97h11m-11 2h11m-11 2h11m-11 2h11", "#77777b", 1)
            + "".join(circle(x, RAIL - 9.1, 4, "#6d6c6e") + circle(x, RAIL - 9.1, 1.6, "#26282d") for x in (-18, 18)))


def ladder(x, y0, y1, color, w=8):
    rungs = "".join(f"M{x} {y}h{w}" for y in range(y0 + 4, y1, 6))
    return line(f"M{x} {y0}V{y1}M{x + w} {y0}V{y1}{rungs}", color, 1.1)


def couplers(w):
    return rect(-1, 91, 16, 4, "#23262c", 1) + rect(w - 15, 91, 16, 4, "#23262c", 1)


def strips(xs, y, h, color="#e8b63a", w=1.8):
    """Reflective strips along a car's side."""
    return path("".join(f"M{x} {y}h{w}v{h}h-{w}z" for x in xs), color)


def tank_car(w, shell, pressure=False, trim="#2b2e34", rail="#3a3e45", mark="#e8b63a", stencil="#e9ecef", top=26):
    """A tank car. General service cars slope to a bottom outlet under a wide top platform; pressure cars are smooth,
    with every valve inside one bonnet and nothing underneath."""
    a, b, mid, low = 17, w - 17, w // 2, 88
    drop = 0 if pressure else 2
    hull = (f"M{a + 17} {top + drop}L{mid} {top}L{b - 17} {top + drop}C{b - 4} {top + drop} {b} 42 {b} 57S{b - 4} {low - drop} {b - 17} {low - drop}"
            f"L{mid} {low}L{a + 17} {low - drop}C{a + 4} {low - drop} {a} 72 {a} 57S{a + 4} {top + drop} {a + 17} {top + drop}z")
    centres = (46, w - 46)
    sills = "".join(rect(x - 44, 86, 88, 6, trim, 1) + rect(x - 14, 91, 28, 3, "#1b1d22") for x in centres)
    saddles = "".join(path(f"M{x - 13} 90V76q0-9 13-9t13 9v14z", "#000", opacity=.2) + path(f"M{x - 10} 90V77q0-7 10-7t10 7v13z", trim)
                      + rect(x - 3, 75, 6, 12, "#fff", 2, opacity=.14) for x in centres)
    ends = (line(f"M3 86V64H12M8 86V64M{w - 3} 86V60H{w - 12}M{w - 8} 86V60M3 75H9M{w - 3} 73H{w - 9}", rail, 1.2)
            + circle(w - 5, 66, 5, "none", stroke=rail, stroke_width=1.3) + circle(w - 5, 66, 1.2, rail)
            + line(f"M4 88v10h9m-9-4h9M{w - 4} 88v10h-9m9-4h-9", rail, 1.2))
    if pressure:
        fittings = (rect(mid - 12, 14, 24, 13, shell, 3) + rect(mid - 12, 14, 24, 13, "url(#barrel)", 3) + rect(mid - 14, 12, 28, 3, trim, 1.5)
                    + rect(mid - 34, 24, 68, 2.4, trim) + line(f"M{mid - 33} 24V10h20m46 14V10h-20M{mid - 33} 17h18m48 0h-18", rail, 1.2))
        outlet = ""
    else:
        fittings = (rect(mid - 20, 13, 21, 12, trim, 1.5) + rect(mid - 22, 11.5, 25, 2.6, rail, 1) + rect(mid + 9, 17, 12, 8, trim, 1.5) + rect(mid + 7, 15.5, 16, 2, rail, 1)
                    + line(f"M{mid - 13} 11v-3m5 3v-3m18 7v-3", rail, 1.6) + rect(mid - 38, 23.5, 76, 2.6, trim)
                    + line(f"M{mid - 37} 24V8h20m54 16V8h-20M{mid - 37} 16h16m58 0h-12", rail, 1.2))
        outlet = path(f"M{mid - 9} 87h18l-4 8h-10z", trim) + rect(mid - 3, 94, 6, 6, "#1b1d22", 1) + line(f"M{mid - 30} 94h60m-60-4v6m60-6v6", rail, 1.3)
    placards = "".join(path(f"M{x} 69l5.500 5.500-5.500 5.500-5.500-5.500z", "#f3f4f5") + path(f"M{x} 70.800l3.700 3.700-3.700 3.700-3.700-3.700z", "#c9362f") for x in (a + 52, b - 52))
    data = path(f"M{b - 88} 58h24v1.600h-24zm0 3.400h24v1.600h-24zm0 3.400h16v1.600h-16zM{a + 64} 56h30v3.200h-30zm0 5.600h20v1.800h-20z", stencil, opacity=.6)
    step = (b - a - 40) / 7
    skin = (rect(a, top - 2, b - a, 68, shell) + data + strips([round(a + 19 + step * i) for i in range(8)], 44, 8, mark)
            + line("".join(f"M{x} {top}V{low}" for x in range(a + 64, b - 40, 58)), "#000", .8, opacity=.22)
            + line("".join(f"M{x + .9} {top}V{low}" for x in range(a + 64, b - 40, 58)), "#fff", .5, opacity=.16)
            + rect(a, top, b - a, low - top, "url(#barrel)")
            + line(f"M{a + 17} {top}q-7 31 0 62M{b - 17} {top}q7 31 0 62", "#000", 1.1, opacity=.35))
    return (couplers(w) + sills + "".join(use("truck", x) for x in centres) + outlet + clip(f"tank{w}", hull, skin) + saddles + placards + fittings
            + ladder(mid - 4, 25, 98, rail) + ends)


def stack_car(well, lower, upper, long_top=False):
    """A well car with two containers. The lower one sits down between the trucks; a long one overhangs on top."""
    def box(x, y, w, color, ribs, dark):
        return (rect(x, y, w, 47, color) + use(ribs, x, y) + rect(x, y, w, 2.4, "#fff", opacity=.28) + rect(x, y + 44, w, 3, "#000", opacity=.24)
                + rect(x, y, 4, 47, "#000", opacity=.2) + rect(x + w - 4, y, 4, 47, "#000", opacity=.2)
                + "".join(rect(cx, cy, 5, 3, dark) for cx in (x, x + w - 5) for cy in (y, y + 44))
                + rect(x + w - 44, y + 9, 26, 2, "#fff", opacity=.6) + rect(x + w - 44, y + 13, 17, 2, "#fff", opacity=.6))
    top = box(10, 5, 320, upper, "ribs53", "#22262c") if long_top else box(48, 5, 244, upper, "ribs40", "#22262c")
    side = "M0 82H38L46 76H294L302 82H340V91H304L294 102H46L36 91H0z"
    return (couplers(340) + use("truck", 27) + use("truck", 313) + box(48, 52, 244, lower, "ribs40", "#22262c") + top
            + clip("well" + lower[1:], side, rect(0, 74, 340, 30, well) + rect(46, 76, 248, 2, "#fff", opacity=.35) + rect(0, 96, 340, 7, "#000", opacity=.2)
                   + line("".join(f"M{x} 78V102" for x in range(76, 290, 38)), "#000", 1, opacity=.25))
            + strips(range(62, 290, 44), 88, 3, "#f0f1f2", 12) + line("M6 82V70h14M334 82V70h-14M6 76h12M334 76h-12", "#4a4e55", 1.2))


def hopper_car(color, accent="#4a4e55"):
    """A covered hopper: curved smooth sides, sloping ends in an open frame, three discharge gates and roof hatches."""
    w = 344
    side = "M16 19H328C332 42 322 60 296 80H48C22 60 12 42 16 19z"
    bays = "".join(path(f"M{x} 79h78l-25 20h-28z", color) + path(f"M{x} 79h78l-25 20h-28z", "#000", opacity=.26) + rect(x + 22, 97, 34, 4, accent, 1)
                   + line(f"M{x + 39} 80V97", "#000", .8, opacity=.3) for x in (52, 133, 214))
    end = (path("M10 20h5v66h-5z", color) + path("M10 20h5v66h-5z", "#000", opacity=.2) + line("M14 42L46 84M14 60l20 24", accent, 1.8) + ladder(3, 22, 98, accent, 7))
    hatches = "".join(rect(x, 12.5, 26, 3.5, accent, 1.5) for x in range(40, 300, 48))
    return (couplers(w) + rect(2, 84, 340, 5, accent, 1) + use("truck", 42) + use("truck", 302) + bays + end + f'<g transform="matrix(-1 0 0 1 {w} 0)">{end}</g>'
            + hatches + rect(12, 15.5, 320, 1.6, accent) + line("".join(f"M{x} 15v4" for x in range(20, 330, 24)), accent, 1)
            + clip("hopper" + color[1:], side, rect(10, 17, 324, 66, color) + seams((98, 172, 246), 19, 82) + rect(10, 19, 324, 62, "url(#shade)")
                   + rect(10, 19, 324, 3, "#fff", opacity=.35)) + strips(range(66, 290, 42), 70, 8))


def box_car(color, roof="#c3c9ce"):
    """A 60-foot boxcar: outside posts, a pair of ribbed plug doors, end ladders and a deep side sill."""
    w = 360
    posts = "".join(f"M{x} 17V88" for x in (*range(24, 130, 15), *range(236, 344, 15)))
    doors = "".join(rect(x, 20, 46, 66, color) + rect(x, 20, 46, 66, "#fff", opacity=.07) + rect(x, 20, 46, 66, "none", stroke="#000", stroke_opacity=.45, stroke_width=1)
                    + line("".join(f"M{x + 3} {y}h40" for y in range(26, 84, 6)), "#000", 1, opacity=.2)
                    + line(f"M{x + 12} 24v58m22-58v58", "#d9dde1", 1, opacity=.75) for x in (134, 181))
    return (couplers(w) + rect(4, 88, 352, 4, "#23262c") + use("truck", 48) + use("truck", 312) + path("M86 90H274L262 98H98z", "#2b2e34")
            + rect(8, 13, 344, 76, color) + line(posts, "#000", 1.8, opacity=.24) + line(posts.replace("17V", "17.500V"), "#fff", .7, opacity=.2, transform="translate(-1.6)")
            + doors + rect(128, 85.5, 104, 2.5, "#2b2e34") + rect(8, 13, 344, 76, "url(#shade)") + rect(6, 11.5, 348, 4, roof, 1)
            + ladder(10, 18, 92, "#d9dde1", 7) + ladder(343, 18, 92, "#d9dde1", 7) + strips((40, 86, 270, 316), 76, 8))


def six_axle_truck(tone, x):
    """The locomotive's three-axle truck: a long cast frame, coil springs and a brake cylinder over each end."""
    frame = "M-56 97v-7q0-3 3-3H53q3 0 3 3v7h-6l-4 4h-9l-5-5H9l-4 5h-10l-4-5h-23l-5 5h-9l-4-4z"
    return at(x, "".join(wheel(a, 10.5) for a in (-41, 0, 41)) + path(frame, tone) + rect(-56, 87, 112, 1.6, "#fff", opacity=.3)
              + "".join(rect(a - 5, 94, 10, 9, tone, 2) + rect(a - 5, 94, 10, 9, "#000", 2, opacity=.18) + circle(a, 98.5, 2.4, "#1f2228") for a in (-41, 0, 41))
              + "".join(rect(a, 90, 8, 9, "#1f2228", 1) + line(f"M{a} 92h8m-8 2.500h8m-8 2.500h8", "#8a8e95", 1) for a in (-28, -14, 13, 27))
              + rect(-50, 83.5, 20, 5, tone, 2) + rect(30, 83.5, 20, 5, tone, 2))


def hood_unit(paint, wing, sill, stripe, rail="#eef0f2", truck="#3f434a", tank="#4d5157", nose_rail=None, shadow="#000"):
    """A GE ES44-style freight locomotive. `paint` covers hood, cab and nose; `wing` is the overhanging radiator;
    `shadow` tints the shading, because plain black turns yellow paint olive."""
    shape = "M20 77V34H122V18H318V13q0-3 4-3h48q4 0 6 3L390 41 421 46q6 1 7 6L431 77z"
    seam = "".join(f"M{x} 42V77" for x in range(132, 316, 15)) + "M122 40H318M318 12V77M384 42V77"
    vents = "".join(rect(x, y, w, h, "#000", 1, opacity=.42) + line("".join(f"M{x + 1} {y + 2 + i * 2.4:.1f}h{w - 2}" for i in range(int((h - 2) / 2.4))), "#fff", .6, opacity=.22)
                    for x, y, w, h in ((196, 23, 22, 14), (262, 22, 14, 16), (280, 22, 14, 16), (28, 52, 7, 22), (39, 52, 7, 22), (50, 52, 7, 22), (68, 46, 14, 28), (90, 46, 9, 12),
                                       (322, 62, 18, 12)))
    mesh = path("M28 35H60V46H34zM64 35H96L92 46H64z", "#000", opacity=.5)
    radiator = (path("M10 23L17 14H116L126 23V31L114 39H22L10 31z", wing) + path("M10 23L17 14H116L126 23z", "#fff", opacity=.16) + path("M10 31L22 39H114L126 31z", "#000", opacity=.35)
                + line("M50 14v17M86 14v17", "#000", .8, opacity=.35))
    cab = (path("M330 22H352V40H328V24zM355 22H366V40H355z", INK) + path("M335 22h7l-6 18h-6v-5zM358 22h3l-5 16v-10z", "#fff", opacity=.22)
           + path("M370 21l5-1 12 21h-15z", INK) + path("M373 23l2-.5 9 16h-4z", "#8ea6bd", opacity=.55) + rect(326, 20, 42, 1.6, "#000", opacity=.35)
           + rect(366, 11.5, 9, 6, "#16191f", 1) + circle(424, 53, 2, "#fff") + circle(425, 58, 2, "#ffe9b0") + line("M396 47V77", "#000", .8, opacity=.25))
    roof = (rect(150, 13, 20, 6, "#33373d", 1) + rect(214, 14, 9, 5, "#33373d", 1) + rect(228, 15, 62, 3.5, "#33373d", 1) + rect(334, 7, 26, 4, "#c9ced3", 2)
            + line("M306 18v-7m-4 0h9m-8-2h6", "#5d6169", 1.4))
    bolts = "".join(circle(x, 80, .9, "#f2c14b") for x in range(40, 420, 38))
    tank_part = (path("M146 84H296L288 103q-1 2-4 2H160q-3 0-5-2l-9-11z", tank) + rect(148, 85, 146, 1.4, "#fff", opacity=.25) + path("M150 96H291L288 103q-1 2-4 2H160q-3 0-5-2z", "#000", opacity=.2)
                 + "".join(rect(x, 85, 46, 11, "#8b8f95", 5.5) + rect(x + 3, 87, 40, 2, "#fff", 1, opacity=.4) for x in (170, 222)))
    front = nose_rail or rail
    steps = (path("M404 83h28v4l-6 17h-20z", "#1d2025") + path("M4 83h20v21H8z", "#1d2025") + line("M408 88h17m-17 5h15m-15 5h13M7 88h14m-13 5h13m-13 5h13", "#dfe3e7", 1.3)
             + path("M424 85h11l6 18q0 4-4 4h-19z", "#2a2d33") + line("M427 90l5 13", "#5d6169", 1.2) + rect(434, 90, 11, 5, "#1c2129", 1.5) + rect(-1, 90, 10, 5, "#1c2129", 1.5))
    rails = (line("M28 77V58M54 77V58M80 77V58M106 77V58M132 77V58M158 77V58M184 77V58M210 77V58M236 77V58M262 77V58M288 77V58M28 58H292l12-10h12M28 67H290", rail, 1.1)
             + line("M6 100V62q0-3 3-3h9M14 77V60", front, 1.5) + line("M403 100l4-22V62q0-3 3-3h4M430 78V60q0-3 3-3h2q3 0 3 3v18", front, 1.5))
    hood_shade = gradient("hoodshade", (0, "#fff", .3), (.2, "#fff", .08), (.45, shadow, 0), (1, shadow, .24))
    return (hood_shade + rect(24, 82, 390, 5, "#171a1f") + tank_part + six_axle_truck(truck, 88) + six_axle_truck(truck, 352) + steps + roof
            + clip("hood", shape, paint + rect(20, 9, 412, 68, "url(#hoodshade)")) + mesh + line(seam, "#000", .8, opacity=.28) + vents + radiator + cab
            + rect(3, 77, 434, 7, sill) + rect(3, 77, 434, 2.6, stripe) + bolts + circle(432, 74, 2.6, "#fff") + circle(432, 74, 2.6, "none", stroke="#2a2d33", stroke_width=1) + rails)


UNIT = 446


def freight(name, loco, units, order, cars):
    """One or two locomotives at the right edge, then the cars named in `order`, repeated until the strip is full."""
    x, i, body = WIDTH - 2 - UNIT * units, 0, "".join(use("unit", WIDTH - 2 - UNIT * (n + 1)) for n in range(units))
    while x > 0:
        x -= cars[order[i % len(order)]][0]
        body = use(order[i % len(order)], x) + body
        i += 1
    ribs = "".join(define(f"ribs{n}", line("".join(f"M{x} 3v41" for x in range(8, w - 4, 7)), "#000", 2, opacity=.13)
                          + line("".join(f"M{x} 3v41" for x in range(10, w - 4, 7)), "#fff", .8, opacity=.16)) for n, w in ((40, 244), (53, 320)))
    defs = (SHADE + BARREL + define("truck", freight_truck()) + ribs + define("unit", loco)
            + "".join(define(key, cars[key][1]) for key in sorted(set(order))))
    save("vehicles", name, f"{WIDTH} 130", f"<defs>{defs}</defs>{body}")


SLATE_BLUE, OXIDE, FOREST, STEEL_GREY, TTX = "#2f567f", "#8f3b30", "#2f6b4d", "#a9b1b8", "#dba23a"
STOCK = {
    "oil": (366, tank_car(366, "#23262b")),
    "acid": (300, tank_car(300, "#2b2f35", top=32)),
    "gas": (398, tank_car(398, "#eef1f3", pressure=True, trim="#aab2b9", rail="#6b727a", mark="#d8483f", stencil="#3a3e45", top=24)),
    "resin": (344, hopper_car("#c9ced2")),
    "grain": (344, hopper_car("#9aa3a8")),
    "stack": (340, stack_car(TTX, SLATE_BLUE, OXIDE)),
    "stack2": (340, stack_car(TTX, FOREST, "#e6e9eb", long_top=True)),
    "stack3": (340, stack_car("#7a3f35", STEEL_GREY, SLATE_BLUE, long_top=True)),
    "box": (360, box_car("#7d3a2f")),
    "box2": (360, box_car("#2d4d78")),
}

# CN: red-orange cab and nose, a pale slanted band, black hood.
CN_RED, CN_BLACK = "#d5392a", "#23262b"
freight("cn", hood_unit(rect(0, 0, 440, 80, CN_BLACK) + path("M306 0H440V80H240z", "#ece8df") + path("M334 0H440V80H268z", CN_RED),
                        CN_BLACK, "#1d2025", "#e9a43a"), 2, ("oil", "oil", "gas", "stack", "stack2", "resin", "box", "acid", "oil"), STOCK)

# CPKC: red with a white sill line; the radiator end is black behind a yellow slash.
CP_RED = "#c1121f"
freight("cpkc", hood_unit(rect(0, 0, 440, 80, CP_RED) + path("M0 0H140L104 80H0z", "#f0c02f") + path("M0 0H126L90 80H0z", "#1f2227"),
                          "#26292f", "#1d2025", "#f4f6f8"), 1, ("grain", "resin", "oil", "gas", "acid", "stack3", "stack", "box", "oil"), STOCK)

# BNSF: orange under a black roof, with yellow lines along the hood and the sill.
BN_ORANGE, BN_YELLOW, BN_BLACK = "#ee5f22", "#f2b632", "#1f2024"
freight("bnsf", hood_unit(rect(0, 0, 440, 80, BN_ORANGE) + rect(100, 0, 218, 34, BN_BLACK) + rect(100, 34, 218, 6, BN_YELLOW) + path("M20 70H440V80H20z", BN_YELLOW) + path("M384 40L394 46 428 50V46L388 38z", BN_BLACK),
                          BN_BLACK, BN_BLACK, "#2a2b30", rail="#2a2b30", truck="#8a8275", tank="#8f8d86", nose_rail="#f4f6f8", shadow="#7a2200"),
        2, ("stack2", "stack", "stack3", "oil", "gas", "box2", "resin", "oil", "acid"), STOCK)

# Union Pacific: yellow under a grey roof, red lines at the roof edge and the sill, grey running gear.
UP_YELLOW, UP_GREY, UP_RED = "#f3b81f", "#80878d", "#c8322b"
freight("up", hood_unit(rect(0, 0, 440, 80, UP_YELLOW) + path("M0 0H440V44L390 41 376 22H318V32H0z", UP_GREY) + path("M100 32H318V22H377l1 2.500H320.500V34.500H100z", UP_RED),
                        "#6b7278", UP_GREY, UP_RED, rail="#e9ecef", truck="#8b9197", tank="#8b9197", shadow="#8a3a00"),
        2, ("grain", "box", "oil", "oil", "stack", "stack3", "gas", "resin", "acid"), STOCK)

# ---------------------------------------------------------------- airliners

WHITE, ALLOY = "#f6f8fa", "#b4bec9"

# One entry per airframe. `hull`, `fin`, `tailplane`, `wing` and `tip` are outlines; `cabin` is the window row (first x, last x, y,
# step, height); `engine` is (intake x, centre y, radius, length); `far` is the other engine.
FRAMES = {
    "737": dict(
        top=150, low=244, tail=180,
        hull="M960 150C1000 150 1022 153 1038 164L1058 180C1078 186 1092 197 1092 206C1092 218 1070 232 1040 238C1015 243 990 244 960 244"
             "H470C410 244 350 232 290 216 240 203 200 194 182 187L180 176C214 162 270 151 336 150z",
        fin="M398 152C374 149 352 144 336 134L226 11Q221 5 214 5H187L216 168 300 190z",
        tailplane="M302 180L152 151Q138 148 130 152L214 187Q264 190 302 180z",
        wing="M690 200C610 184 510 162 410 138L392 139C412 156 432 173 452 191L498 235Q600 237 690 214z",
        tip="M412 138.500L396 130 373 91 364 92 375 124 390 140 368 157 379 158 404 141z",
        flaps="M508 232L466 190 414 146M486 209L566 210M434 164L526 178", track=((448, 197), (476, 221), (422, 173)),
        cockpit="M1016 168L1037 166 1057 181Q1058 184 1052 184L1018 183z", posts="M1029 166l1 18M1043 170l2 14",
        cabin=(348, 966, 186, 11.6, 4), doors=((976, 172, 15, 34), (322, 172, 13, 33)), engine=(752, 222, 27, 104), far=(792, 240, 17, 84), chevrons=True),
    "a321": dict(
        top=148, low=241, tail=82,
        hull="M976 148C1012 148 1036 152 1054 165 1078 176 1092 188 1092 199C1092 214 1068 229 1036 236C1014 240 996 241 976 241"
             "H390C320 241 250 226 190 208 140 193 100 184 84 178L82 168C116 156 170 149 240 148z",
        fin="M292 150C276 148 266 144 256 135L161 15Q155 8 147 8H115L146 164 230 184z",
        tailplane="M206 176L66 146Q52 143 44 147L122 182Q168 186 206 176z",
        wing="M650 200C570 182 470 160 364 136L346 137C368 155 388 171 408 189L450 234Q560 236 650 214z",
        tip="M368 137L350 127 334 86 325 87 331 114 346 138z",
        flaps="M462 231L422 188 370 144M440 208L520 209M390 162L482 176", track=((404, 195), (430, 220), (378, 171)),
        cockpit="M1022 168L1044 166 1065 181Q1066 184 1060 184L1024 183z", posts="M1034 166l1 18M1048 169l3 15",
        cabin=(252, 984, 184, 11.8, 4), doors=((994, 170, 15, 34), (762, 170, 14, 34), (226, 171, 13, 33)), engine=(716, 220, 28, 112),
        far=(758, 239, 17, 90), chevrons=False),
    "e195": dict(
        top=152, low=230, tail=137,
        hull="M984 152C1012 152 1030 156 1044 167L1062 180C1080 187 1092 195 1092 202C1092 212 1066 222 1036 227C1016 230 1000 230 984 230"
             "H440C370 230 300 217 240 203 194 192 156 186 139 181L137 171C170 160 220 153 290 152z",
        fin="M344 154C326 152 314 147 303 138L201 17Q195 10 187 10H155L192 166 280 186z",
        tailplane="M262 178L120 150Q106 147 98 151L180 183Q224 187 262 178z",
        wing="M680 197C590 176 480 151 374 122Q364 119 360 122C384 142 404 159 426 177L468 222Q580 226 680 210z",
        tip="", flaps="M480 219L440 177 384 132M458 197L540 199M406 151L506 167", track=((422, 183), (448, 208), (396, 159)),
        cockpit="M1014 166L1040 165 1063 181Q1064 184 1058 184L1018 182z", posts="M1030 165l2 18M1046 169l3 15",
        cabin=(338, 988, 183, 12.4, 4), doors=((1000, 169, 14, 32), (312, 170, 13, 31)), engine=(740, 212, 27, 112), far=(780, 233, 18, 88), chevrons=False),
    "787": dict(
        top=138, low=233, tail=80,
        hull="M965 138C1010 138 1040 148 1062 166C1080 179 1092 189 1092 199C1092 214 1064 227 1030 231C1010 233 990 233 965 233"
             "H400C330 233 280 224 210 206 150 190 100 180 82 174L80 165C130 148 210 139 300 138z",
        fin="M268 141C254 138 244 133 235 125L141 12Q134 4 124 4H100Q95 4 97 10L144 162 220 176z",
        tailplane="M190 170L64 136Q46 131 38 134L106 176Q150 181 190 170z",
        wing="M640 188C540 168 400 141 270 97Q260 93 258 96C286 120 318 145 350 169L402 228Q520 232 640 212z",
        tip="", flaps="M416 226L366 169 282 105M390 196L490 198M320 136L446 160", track=((346, 176), (378, 207), (312, 147)),
        cockpit="M1016 160L1046 158 1070 176Q1072 180 1066 180L1022 178z", posts="M1040 158l4 21",
        cabin=(234, 966, 177, 11.4, 5), doors=((980, 162, 17, 38), (792, 162, 17, 38), (436, 162, 17, 38), (204, 160, 15, 36)),
        engine=(716, 211, 34, 142), far=(772, 234, 21, 112), chevrons=True),
    "a350": dict(
        top=138, low=233, tail=78,
        hull="M968 138C1012 138 1046 149 1068 167C1084 180 1092 189 1092 198C1092 214 1066 227 1032 231C1012 233 992 233 968 233"
             "H396C326 233 270 223 204 205 146 189 100 180 80 173L78 163C128 147 208 139 300 138z",
        fin="M256 141L236 133 141 13Q135 5 126 5H98L140 160 214 176z",
        tailplane="M188 170L62 137Q42 132 34 135L104 176Q148 181 188 170z",
        wing="M640 188C550 170 424 150 322 126C296 119 282 106 273 82L265 80C267 106 278 124 296 137 318 151 336 160 354 171L402 228Q520 232 640 212z",
        tip="M306 122C290 114 280 102 273 82L265 80C267 106 276 122 292 134z",
        flaps="M416 226L368 169 304 131M392 196L490 198M334 145L452 166", track=((348, 177), (378, 207), (318, 153)),
        cockpit="M1012 168Q1012 157 1024 157H1046L1073 178Q1074 183 1067 183H1024Q1012 183 1012 168z", posts="M1032 158l1 24M1050 161l3 21",
        cabin=(232, 966, 177, 11.4, 5), doors=((980, 162, 17, 38), (770, 162, 17, 38), (440, 162, 17, 38), (202, 160, 15, 36)),
        engine=(712, 211, 34, 144), far=(768, 234, 21, 112), chevrons=False),
}


def turbofan(x, y, r, length, paint, chevrons, dim=False):
    """A nacelle seen from the side: polished intake lip, cowl, fan nozzle and the hot core behind it."""
    back = x - length
    teeth = "".join(f"l{'-' if i % 2 else ''}4 {num(r * 1.3 / 8)}" for i in range(8)) if chevrons else f"v{num(r * 1.3)}"
    cowl = (f"M{x - 4} {num(y - r * .88)}C{x - 20} {num(y - r * 1.02)} {num(x - length * .5)} {num(y - r * 1.03)} {back} {num(y - r * .65)}{teeth}"
            f"C{num(x - length * .5)} {num(y + r * 1.03)} {x - 20} {num(y + r * 1.02)} {x - 4} {num(y + r * .88)}Q{x + 4} {y} {x - 4} {num(y - r * .88)}z")
    name = "far" if dim else "near"
    core = (path(f"M{back + 6} {num(y - r * .46)}L{num(back - length * .13)} {num(y - r * .3)}v{num(r * .6)}L{back + 6} {num(y + r * .46)}z", "#6d6862")
            + path(f"M{num(back - length * .12)} {num(y - r * .18)}L{num(back - length * .25)} {y}l{num(length * .13)} {num(r * .18)}z", "#4b4744"))
    lip = (path(f"M{x - 13} {y - r - 4}h20v{2 * r + 8}h-20Q{x - 7} {y} {x - 13} {y - r - 4}z", "#d5dbe2")
           + line(f"M{x - 13} {y - r - 4}Q{x - 7} {y} {x - 13} {y + r + 4}", "#000", .8, opacity=.3))
    body = clip(name, cowl, rect(back - 4, y - r - 4, length + 12, 2 * r + 8, paint) + lip
                + line(f"M{num(x - length * .58)} {y - r - 4}q5 {r + 4} 0 {2 * r + 8}", "#000", .8, opacity=.28)
                + rect(back - 4, y - r - 1, length + 12, 2 * r + 2, "url(#gloss)")
                + (rect(back - 4, y - r - 4, length + 12, 2 * r + 8, "#1b2430", opacity=.5) if dim else ""))
    return core + body


def airliner(name, frame, body=WHITE, paint="", fin=WHITE, tail="", engine=WHITE, tip=None, belly="", stabilizer=ALLOY, extra="", freighter=False):
    """`body`, `fin`, `engine`, `tip` are colours. `paint` is drawn on the hull and `tail` on the fin, in the same coordinates.
    A freighter has no cabin windows, one crew door and a large cargo door ahead of the wing."""
    f = FRAMES[frame]
    top, low = f["top"], f["low"]
    x0, x1, wy, step, high = f["cabin"]
    entrances = f["doors"][:1] if freighter else f["doors"]
    chevrons = f["chevrons"] and not freighter
    blocked = [(x - 5, x + w + 5) for x, _, w, _ in f["doors"]]
    panes = "".join(f"M{num(x)} {wy - high / 2:.1f}v{high}" for x in (x0 + i * step for i in range(int((x1 - x0) / step) + 1))
                    if not any(a < x < b for a, b in blocked))
    doors = "".join(rect(x, y, w, h, "none", 4, stroke="#1d2835", stroke_opacity=.5, stroke_width=1) + rect(x + w / 2 - 2, wy - 4, 4, 7, "#26323f", 2)
                    for x, y, w, h in entrances)
    if freighter:
        panes = ""
        doors += (rect(836, top + 11, 98, 58, "none", 5, stroke="#1d2835", stroke_opacity=.55, stroke_width=1.2) + line(f"M838 {top + 17}h94", "#1d2835", .8, opacity=.4)
                  + line("".join(f"M{x} {top + 65}v3" for x in range(846, 930, 11)), "#1d2835", 1.6, opacity=.5))
    ex, ey, er, el = f["engine"]
    cockpit = path(f["cockpit"], "#161c25") + path(f["cockpit"], "url(#glass)") + line(f["posts"], "#cfd6de" if frame != "a350" else "#3b4552", 1.4)
    pods = "".join(at(x, path("M24-3Q-6-6-24 1-4 6 24 4z", "#8792a0"), y) for x, y in f["track"])
    wing = (path(f["wing"], "url(#under)") + line(f["flaps"], "#5d6875", 1, opacity=.65) + pods
            + line(re.match(r"M[\d. ]+C[\d. ]+", f["wing"]).group(), "#eef2f6", 2.2)  # the lit leading edge
            + (path(f["tip"], tip) if tip and f["tip"] else ""))
    hump = path(f"M560 {top + 1}q8-7 24-7h34q16 0 24 7z", body) + path(f"M560 {top + 1}q8-7 24-7h34q16 0 24 7z", "#000", opacity=.07)
    mast = path(f"M868 {top + 1}l-5-8h5l7 8zM420 {top + 1}l-4-7h4l6 7z", "#7d8894")
    bulge = f"M{ex - 40} {low - 8}Q{ex - 150} {low + 12} {ex - 330} {low - 5}z"
    keel = path(bulge, belly or body) + path(bulge, "#000", opacity=.3)
    save("vehicles", name, "1100 260",
         "<defs>" + gradient("gloss", (0, "#000", .1), (.13, "#fff", .32), (.34, "#fff", .06), (.5, "#000", 0), (.8, "#000", .13), (1, "#000", .36))
         + gradient("glass", (0, "#8ea6bd", .75), (.6, "#52677d", .3), (1, "#000", 0))
         + gradient("under", (0, "#c3ccd6", 1), (.55, "#a3aebb", 1), (1, "#76828f", 1))
         + gradient("edge", (0, "#fff", .1), (.35, "#fff", 0), (1, "#000", .14), across=True) + extra + "</defs>"
         + path(f"M{ex - 60} {low - 3}L{ex - 230} {low + 11}q-26 4-34 0L{ex - 210} {low - 4}z", "#7c8794")
         + turbofan(*f["far"], engine, chevrons, dim=True)
         + clip("finshape", f["fin"], rect(80, 0, 330, 200, fin) + tail + line(re.match(r"[^LQ]*L[\d. ]+", f["fin"]).group(), "#fff", 3, opacity=.3)
                + rect(80, 0, 330, 200, "url(#edge)"))
         + hump + mast + keel
         + clip("hullshape", f["hull"], rect(70, top - 2, 1030, low - top + 6, body) + paint + rect(70, top, 1030, low - top, "url(#gloss)")
                + line(f"M1050 {top}q14 45 0 {low - top}M860 {top}v{low - top}M700 {top}v{low - top}M330 {top}v{low - top}", "#000", .7, opacity=.13))
         + line(panes, "#2c3948", 4.6, stroke_linecap="round") + doors + cockpit
         + path(f["tailplane"], stabilizer) + path(f["tailplane"], "url(#under)", opacity=.55)
         + path(f"M{ex - 38} {ey - er + 4}L{ex - 70} {ey - er - 5}H{ex - el - 20}V{ey - er + 14}z", "#a9b4c0")
         + wing + turbofan(ex, ey, er, el, engine, chevrons))


# Air Canada: white over a black belly, black engines and fin. The rondelle becomes a plain red ring.
JET = "#17191d"
airliner("aircanada", "737", paint=path("M1092 210C1070 224 1030 227 980 227H520C470 227 430 236 396 252H1092z", JET), belly=JET, fin=JET,
         tail=circle(256, 92, 25, "none", stroke="#d8242b", stroke_width=6), engine=JET, tip=JET)

# WestJet: white, with a teal and navy rear body and a fin of pale teal peaks.
TEAL, INDIGO = "#0f7c85", "#1c1f4c"
airliner("westjet", "737", paint=path("M580 250C510 240 456 200 396 146H170V250z", TEAL) + path("M402 146H200L228 172 246 208 270 180H358z", INDIGO),
         fin="#eef4f5", engine=WHITE, tip=INDIGO,
         tail=path("M160 122L420 116V200H160z", INDIGO) + path("M160 96L232 66 256 92 330 62V0H160z", "#93c4c9") + path("M160 0H280V44L236 30 214 58 192 40 160 60z", TEAL))

# Porter's Embraer E195-E2: plain white, a navy fin with a fine slanted weave.
weave = "".join(f"M{x} {y}l16-9" for y in range(24, 190, 12) for x in range(120 + y % 24, 360, 26))
airliner("porter", "e195", body="#f1f4f7", fin="#17234f", tail=line(weave, "#5b7fb8", 2.6, opacity=.75), engine="#eef1f5")

# Delta: white over navy, navy engines, red facets on a navy fin.
DELTA, MAROON = "#13224a", "#8c1531"
airliner("delta", "a321", paint=path("M1092 206C1070 220 1036 224 990 224H470C420 224 380 232 340 250H1092z", DELTA), fin=DELTA,
         tail=path("M112 38L180 38 240 116 226 170H140z", "#cc1b33") + path("M150 100L196 60 240 116 226 170H164z", MAROON)
         + path("M122 70L166 82 176 112 172 170H160L162 118 126 88z", DELTA), engine=DELTA, tip=DELTA, belly=DELTA)

# United: white, a blue wave along the pale belly, and a tail that brightens towards its foot.
UNITED = "#0a45b5"
airliner("united", "737",
         paint=path("M1092 212C1000 226 900 214 760 218 600 224 470 236 400 220 330 204 260 186 170 178V252H1092z", UNITED)
         + path("M1092 216C1000 231 900 220 760 224 600 230 470 244 400 230 330 216 260 198 170 190V252H1092z", "#c9d3de"), belly="#c9d3de",
         fin=UNITED, tail=path("M150 190V104C210 66 300 84 420 150V190z", "#2f7fe0") + path("M150 190V136C210 104 290 112 420 168V190z", "#5aa8ee"),
         engine=UNITED, tip=UNITED)

# American: silver, with red and blue bars stepping across the fin.
def bar(y, h, left, right):
    edge = lambda v: 198 + (v - 5) * .62
    return f"M{edge(y) if left is None else left:.0f} {y}H{edge(y) if right is None else right:.0f}L{edge(y + h) if right is None else right:.0f} {y + h}H{edge(y + h) if left is None else left:.0f}z"


airliner("american", "737", body="#d3dae1", engine="#d3dae1", tip="#d3dae1", fin="#eef2f5",
         tail=path("".join(bar(y, 9.5, 170, None) for y in range(5, 150, 19)), "#c4262e")
         + path("".join(bar(y, 9.5, None, 420) for y in range(14, 100, 19)), "#1b4f9c"),
         paint=path("M170 176H296L286 188H170z", "#c4262e"))

# Alaska: white, a midnight-blue fin, and green and teal ribbons sweeping under the tail.
airliner("alaska", "737", fin="#06305a", engine=WHITE, tip="#06305a",
         tail=path("M160 128C230 112 310 124 420 160V200H160z", "#1c8fa6") + path("M160 142C230 126 310 136 420 168V200H160z", "#6db33f"),
         paint=path("M396 148C360 190 330 214 300 232H170V148z", "#06305a") + path("M396 148H414C384 196 352 226 326 240H300C334 216 364 190 396 148z", "#6db33f")
         + path("M414 148H428C402 196 372 230 348 246H326C352 226 384 196 414 148z", "#1c8fa6"))

# Southwest: bold blue, with yellow and red sweeping from the belly up the fin.
BOLD, SUN, HEART = "#2f48bd", "#ffbf27", "#dd2a2b"
airliner("southwest", "737", body=BOLD, belly=BOLD, engine=BOLD, tip=SUN, fin=HEART,
         paint=path("M600 254C500 246 440 214 402 146H336C360 200 420 240 500 254z", SUN) + path("M510 254C430 242 366 202 342 146H222C244 196 300 236 380 254z", HEART)
         + line("M600 254C500 246 440 214 402 146", "#fff", 3) + line("M510 254C430 242 366 202 342 146M380 254C300 236 244 196 222 146", "#fff", 3.5),
         tail=path("M420 152H342L196 0H216L240 5 340 128z", SUN) + line("M346 156L196 0", "#fff", 4) + path("M176 84L236 170H176z", BOLD) + line("M172 78L238 172", "#fff", 3.5))

# ANA: white over pale grey, dark blue climbing into the fin with a light-blue band beneath.
MOHICAN, TRITON = "#15388f", "#3f9bdc"
airliner("ana", "787", belly="#dde3ea",
         paint=path("M1092 206C900 210 720 208 560 206H60V240H1092z", "#dde3ea") + path("M1064 200C900 204 720 204 560 194 440 186 360 172 250 136H60V168C160 174 300 196 560 206 720 212 900 210 1064 205z", TRITON)
         + path("M1064 200C900 202 720 200 560 188 440 178 360 164 262 136H120C230 156 380 186 560 196 720 204 900 205 1064 203z", MOHICAN),
         fin=MOHICAN, tail=path("M260 146L120 2H150L290 146z", "#fff") + path("M250 146L112 2H126L264 146z", TRITON))

# JAL: all white, a plain red disc on the fin.
airliner("jal", "a350", fin=WHITE, tail=circle(158, 92, 27, "#c9151e"), tip=WHITE)

# Singapore Airlines: white, a gold and navy cheatline, a navy fin with a sweep of gold.
SIA, SIA_GOLD = "#13274d", "#e2a93b"
airliner("singapore", "a350", fin=SIA, tip=SIA,
         paint=path("M1080 196C900 190 500 190 78 176V184C500 200 900 200 1070 206z", SIA) + path("M1084 191C900 185 500 185 78 171V175C500 189 900 189 1080 195z", SIA_GOLD),
         tail=path("M90 150C150 144 200 128 244 100L262 142H90z", SIA_GOLD) + path("M90 150C150 150 210 146 262 130V180H90z", SIA) + path("M108 78C140 78 164 66 182 46L190 60C172 82 144 92 112 92z", SIA_GOLD))

# Cathay Pacific: white with a pale jade belly and a deep jade fin.
JADE = "#0c5a60"
airliner("cathay", "a350", fin=JADE, tip=WHITE, belly="#dde8e7",
         paint=path("M1092 208C1000 216 900 210 760 206 500 200 300 196 78 176V240H1092z", "#dde8e7") + path("M1078 184C1060 196 1040 202 1012 204 1030 194 1040 188 1048 184z", JADE),
         tail=path("M110 120C150 116 196 100 226 128L262 142V180H110z", "#0f6f74") + path("M112 146C150 150 190 140 236 150V166H112z", "#dfeae9"))

# Korean Air: light blue above, a silver line, pale below.
AZURE = "#68bde3"
airliner("korean", "787", body=AZURE, fin=AZURE, engine="#e8edf1", belly="#e6ebef",
         paint=path("M1092 212C1010 222 930 206 800 204 600 201 360 216 78 180V240H1092z", "#aab6c2") + path("M1092 216C1010 227 930 211 800 209 600 206 360 221 78 185V240H1092z", "#e6ebef"),
         tail=path("M90 150V96C130 108 190 104 262 142V180H90z", "#2d86bd") + path("M90 160V122C130 130 190 126 262 146V180H90z", "#15457f"))

# China Airlines: white, indigo and lavender along the belly, a pale lavender fin with soft plum-blossom pinks.
PLUM, LILAC = "#3d3c86", "#a9a8d8"
airliner("chinaairlines", "a350", fin="#f7f5fb", tip=PLUM, belly=PLUM,
         paint=path("M1092 194C1040 202 960 206 880 214 760 226 600 214 460 210 340 206 240 196 78 172V240H1092z", LILAC)
         + path("M1092 200C1040 210 960 214 880 222 760 230 600 222 460 220 340 216 240 208 78 184V240H1092z", PLUM),
         tail=path("M90 170V112C140 124 200 118 262 140V190H90z", "#cfcdea") + circle(150, 104, 30, "#f3b9cc", opacity=.8) + circle(178, 122, 24, "#e88dab", opacity=.8)
         + circle(136, 128, 20, "#e27c9f", opacity=.75) + circle(162, 82, 16, "#f7cdd9", opacity=.9))

# EVA Air: white over dark green with an orange line between; the green climbs the tail and turns to lime.
EVA, ORANGE = "#0a5a3c", "#ee7a2b"
airliner("eva", "787", belly=EVA, tip=WHITE,
         paint=path("M1092 203C1030 209 960 208 880 208H520C400 208 310 190 244 136H60V240H1092z", ORANGE)
         + path("M1092 207C1030 213 960 212 880 212H520C396 212 300 194 232 136H60V240H1092z", EVA) + path("M400 240C300 226 230 190 190 136H60V240z", "#17804c"),
         fin="url(#lime)", tail=path("M268 150C240 146 226 136 214 124L108 4H90L112 60C140 110 170 140 200 170z", "#2f9d55", opacity=.55)
         + circle(156, 86, 25, "#f1f6ec") + circle(156, 86, 21, "none", stroke=ORANGE, stroke_width=2.2),
         extra=gradient("lime", (0, "#a9cf52", 1), (.45, "#4fae58", 1), (.85, "#17804c", 1)))

# STARLUX: white, a black belly under a rose-gold line, and a charcoal tail with a fine weave.
CHAR, ROSE = "#25211f", "#bd8c67"
lattice = "".join(f"M{x} 0l-130 180" for x in range(120, 440, 9)) + "".join(f"M{x} 0l130 180" for x in range(-40, 280, 9))
airliner("starlux", "a350", fin=CHAR, tip=CHAR, engine=CHAR, belly=CHAR,
         paint=rect(60, 130, 1040, 110, CHAR) + line(lattice, "#8a7a6c", .7, opacity=.35)
         + path("M1100 206L1092 210C1050 222 1000 224 920 225 760 227 600 216 480 213 372 210 300 194 250 130H1100z", ROSE)
         + path("M1100 196L1092 200C1050 212 1000 214 920 216 760 220 600 208 480 206 380 204 310 190 262 130H1100z", WHITE),
         tail=line(lattice, "#8a7a6c", .7, opacity=.4) + path("M124 62L176 50 192 70 140 82z", "#efe9e4") + path("M138 94L200 80 216 100 154 114z", ROSE))

# Air China: white over grey, two dark-blue lines along the body, red feathers on a white fin.
airliner("airchina", "787", belly="#c6ccd3", fin="#fafbfc",
         paint=path("M1092 200C900 204 500 206 78 180V240H1092z", "#c6ccd3") + path("M1092 193C900 196 500 197 78 170V177C500 204 900 203 1092 200z", "#1c3f86")
         + path("M1092 204C900 208 500 209 78 183V185.500C500 211.500 900 210.500 1092 206.500z", "#1c3f86"),
         tail=path("M136 122C120 88 140 56 188 52 158 68 148 90 156 122zM162 122C154 98 166 82 198 78 178 92 172 104 176 122z", "#d5202c"))

# Sichuan Airlines: white over grey, a red fin whose colour runs forward along the windows to a point; a white disc on the fin.
CHILI = "#df1f27"
airliner("sichuan", "a350", fin=CHILI, tip=CHILI, belly="#cfd6dd",
         paint=path("M1092 206C900 212 500 212 78 180V240H1092z", "#cfd6dd") + path("M968 192C760 190 520 189 420 176 340 164 290 150 262 136H60V190C300 198 620 200 968 192z", CHILI)
         + path("M930 199C700 206 400 205 78 192V195C400 209 700 210 930 199z", "#b3141c"),
         tail=circle(160, 86, 26, "#fff"))

# ---------------------------------------------------------------- cargo planes

# FedEx: white, with a purple rear body and fin behind a slanted orange edge.
PURPLE, FEDEX_ORANGE = "#4d148c", "#f26a21"
airliner("fedex", "787", freighter=True, fin=PURPLE, engine=WHITE,
         paint=path("M70 130H280L352 240H70z", PURPLE) + path("M280 130H291L363 240H352z", FEDEX_ORANGE))

# UPS: white, with a brown tail that runs forward along the roof and a gold line sweeping under it.
BROWN, GOLD = "#3a2418", "#f5a81c"
airliner("ups", "787", freighter=True, fin=BROWN, engine=WHITE,
         paint=path("M70 130H740C600 144 420 160 306 240H70z", BROWN) + path("M800 134C640 150 470 178 360 240H300C400 164 560 146 740 134z", GOLD))

# Cargojet: white with a red and a black line along the body; a black fin with fine lines, a gold ring and a red disc.
airliner("cargojet", "787", freighter=True, fin="#14171d", engine=WHITE,
         paint=line("M1096 190C1040 210 960 208 860 208H440C360 206 270 186 170 160", "#d3202f", 5) + line("M1096 197C1040 217 960 215 860 215H440C360 213 270 193 170 167", "#14171d", 4),
         tail=line("".join(f"M90 {y}H200" for y in range(40, 150, 10)), "#cfd6de", 1.2, opacity=.55) + circle(178, 106, 28, "#14171d")
         + circle(178, 106, 24, "none", stroke="#f0b429", stroke_width=4) + circle(178, 106, 16, "#d3202f"))


# ---------------------------------------------------------------- private jets

JET_HULL = ("M770 130C800 130 818 136 834 148L852 158C864 163 870 168 870 172C870 177 856 181 836 184C816 187 796 188 770 188"
            "H470C420 188 370 181 320 169 290 161 262 153 241 147L237 139C258 133 300 130 350 130z")
JET_FIN = "M392 131C366 129 350 124 340 114L290 50Q286 44 278 44H242Q236 44 238 50L262 140 330 150z"
JET_WING = "M694 183C650 172 556 168 466 157L448 158C462 172 478 186 494 200C560 205 640 201 694 183z"


def private_jet(name, body, stripe, second, window_rim, engine):
    """A long-range business jet: T-tail, engines on the rear fuselage, eight big oval windows. About 60% of an airliner's length."""
    windows_ = "".join(f'<ellipse cx="{x}" cy="151" rx="9" ry="7.5"/>' for x in range(492, 750, 34))
    shines = "".join(f"M{x - 6} 148q3-3.500 8-3.500" for x in range(492, 750, 34))
    cockpit = "M797 142L817 141 839 154.500Q840 157 836 157L801 155z"
    far_tail = path("M284 52L226 66Q219 68 223 70L262 62 300 58z", "#7c8794")
    near_tail = "M318 50L214 27Q203 25 197 28L252 55Q290 60 318 50z"
    body_paint = (rect(230, 126, 650, 66, body) + line("M874 171C820 168 760 170 690 170H500C420 170 340 160 232 143", stripe, 3.4)
                  + line("M874 176C820 173 760 175 690 175H500C420 175 340 165 232 148", second, 1.2))
    save("vehicles", name, "1100 260",
         "<defs>" + gradient("gloss", (0, "#000", .08), (.13, "#fff", .34), (.34, "#fff", .08), (.5, "#000", 0), (.8, "#000", .13), (1, "#000", .34))
         + gradient("glass", (0, "#8ea6bd", .75), (.6, "#52677d", .3), (1, "#000", 0))
         + gradient("under", (0, "#c3ccd6", 1), (.55, "#a3aebb", 1), (1, "#76828f", 1))
         + gradient("edge", (0, "#000", .12), (.6, "#000", 0), (1, "#fff", .12), across=True) + "</defs>"
         + at(0, far_tail + path("M560 184L640 196 610 207Q560 208 520 200z", "#7c8794")
              + clip("finshape", JET_FIN, rect(230, 40, 170, 112, body) + line("M352 146L262 40", stripe, 3.4) + line("M344 146L254 40", second, 1.2)
                     + rect(230, 40, 170, 112, "url(#edge)"))
              + path("M600 187Q560 200 500 198 450 194 420 183z", body) + path("M600 187Q560 200 500 198 450 194 420 183z", "#000", opacity=.28)
              + clip("hullshape", JET_HULL, body_paint + rect(230, 130, 650, 58, "url(#gloss)")
                     + line("M848 130q8 28 0 58M788 130v58M470 130v58", "#000", .7, opacity=.14)
                     + path("M300 158Q370 166 440 158 420 178 370 179 320 176 300 158z", "#000", opacity=.2))
              + rect(757, 138, 23, 42, "none", 5, stroke=window_rim, stroke_opacity=.7, stroke_width=1.1)
              + group(windows_, fill="#1b2431", stroke=window_rim, stroke_width=1.6) + line(shines, "#a9c1d6", 1.8, opacity=.7, stroke_linecap="round")
              + path(cockpit, "#161c25", stroke=window_rim, stroke_width=1) + path(cockpit, "url(#glass)") + line("M819 142l3 15", "#cfd6de", 1.4)
              + path(near_tail, "url(#under)") + line("M318 50L214 27", "#eef2f6", 1.8)
              + turbofan(424, 143, 21, 114, engine, False)
              + path(JET_WING, "url(#under)") + line("M500 193L470 164M520 191L640 189", "#5d6875", 1, opacity=.6)
              + line("M694 183C650 172 556 168 466 157", "#eef2f6", 2.2)
              + path("M468 157.500C452 154 442 142 435 121L427 120C429 140 436 152 448 159z", stripe), y=15))


# White with a slim navy line, and midnight blue with a silver line.
private_jet("jet-white", WHITE, "#1b2c54", "#9aa8b8", "#56667a", "#e8ecf1")
private_jet("jet-navy", "#17213f", "#c9d2dc", "#7f8da3", "#c9d2dc", "#17213f")


# ---------------------------------------------------------------- scenery: tiles that repeat every 1600 units

TILE = 1600


def ridge(seed, base, swing, waves, step=20):
    """A smooth outline built from whole sine waves, so both ends of the tile meet."""
    rng = random.Random(seed)
    parts = [(k, rng.random() * math.tau, a) for k, a in waves]
    return [(x, base + swing * sum(a * math.sin(math.tau * k * x / TILE + p) for k, p, a in parts)) for x in range(0, TILE + 1, step)]


def height(points, x):
    """The outline's y at x."""
    step = points[1][0] - points[0][0]
    i = int(x % TILE // step)
    (x0, y0), (_, y1) = points[i], points[i + 1]
    return y0 + (y1 - y0) * (x % TILE - x0) / step


def land(points, fill, **extra):
    return path("M" + "L".join(f"{x} {y:.1f}" for x, y in points) + "V200H0z", fill, **extra)


def wrap(x, body, y=0, reach=120):
    """Place something, and repeat it over the seam when it crosses one."""
    x %= TILE
    copies = [x] + ([x + TILE] if x < reach else []) + ([x - TILE] if x > TILE - reach else [])
    return "".join(f'<g transform="translate({cx:.0f} {y:.1f})">{body}</g>' for cx in copies)


# Far: pale mountains, a hazy ridge, then a wooded one.
def mountains(seed, base, low, high, count, light, dark):
    rng = random.Random(seed)
    one = [(i * TILE / count + rng.uniform(-18, 18), rng.uniform(low, high) if i % 2 else rng.uniform(high + 6, base)) for i in range(count)]
    pts = [(x + k * TILE, y) for k in (-1, 0, 1) for x, y in one]
    out = path("M-1600 200L" + "L".join(f"{x:.0f} {y:.0f}" for x, y in pts) + "L3200 200z", light)
    for (px, py), (x, y), (nx, ny) in zip(pts, pts[1:], pts[2:]):
        if y < py and y < ny and -200 < x < TILE + 200:  # the shaded side of each peak
            w, h = nx - x, ny - y
            out += path(f"M{x:.0f} {y:.0f}L{nx:.0f} {ny:.0f} {x + w * .62:.0f} {ny + 14:.0f} {x + w * .3:.0f} {y + h * .8:.0f} {x + w * .4:.0f} {y + h * .55:.0f} {x + w * .14:.0f} {y + h * .4:.0f}z", dark)
    return out


haze = ridge(21, 104, 8, ((2, 1), (5, .6), (9, .25)))
woods = ridge(5, 118, 7, ((3, 1), (4, .7), (11, .2)))
tips = "".join(f"M{x} {height(woods, x) + 4:.0f}l4-{h} 4 {h}z" for x, h in
               ((x + 1, random.Random(x).randint(7, 13)) for x in range(0, TILE - 8, 8)))
save("scenery", "far", f"{TILE} 200", mountains(8, 96, 40, 66, 22, "#b7d1de", "#a8c6d5") + land(haze, "#a3c8c6")
     + path(tips, "#86b6a4") + land(woods, "#86b6a4"))

# Near: fields, trees, a farm, a small town, a signal and a line of telegraph poles.
PINES = ("#3d8260", "#347657", "#4a8d69")
LEAVES = ("#4b8f6a", "#417f5e", "#5a9b75")


def pine(h, tone):
    w = h * .36
    tiers = "".join(f"M0-{h * (1 - i * .24):.0f}L{w * (.5 + i * .25):.1f}-{h * (.62 - i * .22):.0f}H-{w * (.5 + i * .25):.1f}z" for i in range(3))
    return rect(-1.2, -h * .2, 2.4, h * .22, "#4d5a4e") + path(tiers, PINES[tone])


def tree(h, tone):
    r = h * .3
    crown = "".join(circle(x * r, -h + r + y * r, r * k, LEAVES[tone]) for x, y, k in ((0, 0, 1), (-.75, .7, .78), (.75, .65, .8), (0, 1, .85)))
    return rect(-1.4, -h * .4, 2.8, h * .42, "#56604f") + crown + circle(-r * .3, -h + r * .8, r * .55, "#fff", opacity=.08)


def house(w, h, wall, roof):
    glass = "".join(rect(-w / 2 + 4 + i * 8, -h + 4, 3.4, 4.6, "#6f8792") for i in range(int((w - 6) // 8)))
    return rect(-w / 2, -h, w, h + 6, wall) + path(f"M{-w / 2 - 2:.1f}-{h}l{w * .22 + 2:.1f}-{h * .55:.1f}h{w * .56:.1f}l{w * .22 + 2:.1f} {h * .55:.1f}z", roof) + glass


WALL, SLATE = "#d3dcdb", "#74868c"
barn = (path("M-24 6V-20L-15-32H15L24-20V6z", "#94685d") + path("M-26-19-16-33H16L26-19 22-18 13-29H-13L-22-18z", "#6a7276")
        + rect(-7, -13, 14, 19, "#7b554c") + line("M-7-13l14 19m0-19l-14 19", "#b39c93", 1) + rect(-3, -26, 6, 6, "#7b554c")
        + rect(30, -44, 13, 50, "#a9b7b8") + path("M30-44q6.500-9 13 0z", "#8b9b9e") + line("M30-34h13m-13 10h13m-13 10h13m-13 10h13", "#93a3a5", .8))
church = (rect(-22, -18, 30, 24, WALL) + path("M-25-18l7-11h22l7 11z", SLATE) + rect(4, -34, 13, 40, "#dbe3e2") + path("M3-34l7.500-24 7.500 24z", SLATE)
          + rect(8.5, -28, 4, 7, "#6f8792", 2) + "".join(rect(x, -12, 3.6, 8, "#6f8792", 1.8) for x in (-18, -10, -2)))
tower = (line("M-9 6-6-34M9 6 6-34M0 6v-40M-8-8 7-20M8-8-7-20", "#7f9195", 1.6) + path("M-14-36q0-3 3-3h22q3 0 3 3v11q-4 7-14 7t-14-7z", "#c0cccc")
         + path("M-14-38Q0-52 14-38z", "#a4b3b5") + rect(-14, -33, 28, 1.6, "#a4b3b5"))
elevator = (rect(-13, -46, 26, 52, "#b9a79b") + path("M-13-46l6-13H7l6 13z", "#8d8580") + rect(-6, -66, 12, 12, "#b9a79b") + path("M-8-66l3-5H5l3 5z", "#8d8580")
            + path("M13-22l18 8V6H13z", "#a99a90") + rect(-4, -34, 8, 6, "#8d8580"))
signal = (rect(-1.5, -62, 3, 72, "#56636b") + rect(-6, -82, 12, 28, "#2f3a42", 4) + circle(0, -76, 3, "#5c3b3b") + circle(0, -68, 3, "#5d5538")
          + circle(0, -60, 3, "#58c48c") + line("M4 10V-54M8 10V-54" + "".join(f"M4 {y}h4" for y in range(-48, 8, 8)), "#6d7a82", 1)
          + rect(7, -8, 14, 18, "#8a989e", 1))
fields = ridge(31, 122, 5, ((1, 1), (3, .7), (6, .3)))
meadow = ridge(12, 140, 4, ((2, 1), (5, .5)))
rng = random.Random(17)
stand = ""
for x, kinds in ((70, "ppt"), (190, "tpptp"), (330, "tt"), (505, "ptp"), (640, "tptt"), (800, "pppt"), (930, "tp"), (1130, "ptt"), (1300, "pppptp"),
                 (1440, "tt"), (1545, "ptpp")):
    for i, kind in enumerate(kinds):
        px, h, tone = x + i * 17 + rng.randint(-4, 4), rng.randint(36, 56), rng.randrange(3)
        stand += wrap(px, pine(h + 10, tone) if kind == "p" else tree(h, tone), height(fields, px) + 5)
town = "".join(wrap(x, body, height(fields, x) + 2) for x, body in
               ((1010, house(26, 15, WALL, SLATE)), (1038, church), (1066, house(24, 17, "#c5b8ac", "#7d7672")), (1094, house(28, 14, WALL, "#8a6f66")),
                (1000, tower), (1120, house(20, 16, "#cdd6d3", SLATE))))
farm = "".join(wrap(x, body, height(fields, x) + 3) for x, body in ((410, barn), (478, house(26, 16, WALL, SLATE)), (735, elevator)))
rows = "".join(line(f"M{x} {height(meadow, x) - 1:.0f}l-{26 + i * 2} 22", "#3c8159", 1.6, opacity=.5) for i, x in enumerate(range(560, 740, 14)))
bush = path("M-11 3q-1-7 5-7 2-6 8-4 6-1 6 4 5 1 4 7z", "#418461")
hedge = "".join(wrap(x + x * 7 % 9, bush, height(meadow, x)) for x in list(range(40, 330, 19)) + list(range(1180, 1500, 23)))
POLES = 200
poles = "".join(path(f"M{x - 1} 76h2v74h-2zM{x - 7} 80h14v1.500h-14zM{x - 5} 85h10v1.300h-10z", "#6f7f74") for x in range(100, TILE, POLES))
wires = line("".join(f"M{x} {y}q{POLES / 2:.0f} {sag} {POLES} 0" for x in range(-100, TILE, POLES) for y, sag in ((79, 14), (84, 12))),
             "#7f9490", .7, opacity=.8)
save("scenery", "near", f"{TILE} 200", stand + farm + town + land(fields, "#5b9f78") + poles + wires
     + land(meadow, "#478c66") + rows + hedge + at(1236, signal, 152))

# Track: rail top on y=168, on sleepers in ballast, with grass along the edge.
rng = random.Random(2)
stones = {tone: "" for tone in ("#a2a7a8", "#7c8284", "#8f9596")}
for _ in range(620):
    x, y, r = rng.uniform(3, TILE - 6), rng.uniform(176, 191), rng.uniform(1, 2.2)
    stones[rng.choice(list(stones))] += f"M{x:.0f} {y:.0f}l{r:.1f}-{r:.1f} {r:.1f} {r:.1f}-{r * .6:.1f} {r * .7:.1f}z"
edge = ridge(9, 191, 1.6, ((7, 1), (16, .8), (33, .6)), 10)
save("scenery", "track", f"{TILE} 200",
     path("M0 173H1600V200H0z", "#8a9091") + "".join(path(d, tone) for tone, d in stones.items())
     + path("".join(f"M{x} 173h10v5.500h-10z" for x in range(5, TILE, 20)), "#5f5a55") + path("".join(f"M{x} 173h10v1.200h-10z" for x in range(5, TILE, 20)), "#7b756f")
     + rect(0, 168, TILE, 6, "#6a5f5a") + rect(0, 168, TILE, 1.8, "#d3dae0") + rect(0, 172.6, TILE, 1.4, "#4c4441")
     + path("".join(f"M{x} 171.500h4v2.500h-4z" for x in range(8, TILE, 20)), "#3f3a38") + land(edge, "#478c66"))


# Clouds: rounded heaps with a flat base, in three depths, and a few thin streaks.
def cloud(w, seed, body, under):
    rng, n = random.Random(seed), max(3, round(w / 34))
    out = rect(0, -w * .1, w, w * .1, body, w * .05) + path(f"M{w * .05:.0f} 0Q{w * .2:.0f}-{w * .06:.0f} {w * .42:.0f}-{w * .035:.0f}T{w * .74:.0f}-{w * .04:.0f} {w * .95:.0f} 0z", under)
    for i in range(n):
        t = (i + .5) / n
        r = w * rng.uniform(.085, .125) * (.7 + .85 * math.sin(math.pi * t))
        out = circle(w * (.07 + .86 * t), -max(r, w * .035) * .98 - w * .01, r, body) + out if i % 2 else out.replace("<rect", circle(
            w * (.07 + .86 * t), -r * .98 - w * .01, r, body) + "<rect", 1)
    return out


def sky(layer, opacity, body, under):
    return group("".join(wrap(x, cloud(w, x + w, body, under), y, 330) for x, y, w in layer), opacity=opacity)


streaks = "".join(wrap(x, path(f"M0 2Q{w * .3:.0f}-4 {w} 1 {w * .5:.0f} 6 0 2zM{w * .25:.0f} 9Q{w * .6:.0f} 4 {w * 1.1:.0f} 9 {w * .6:.0f} 12 {w * .25:.0f} 9z", "#fff"), y, 330)
                  for x, y, w in ((120, 22, 210), (700, 14, 260), (1180, 40, 180), (1500, 92, 200)))
save("scenery", "clouds", f"{TILE} 200",
     group(streaks, opacity=.5)
     + sky(((40, 74, 150), (430, 80, 180), (860, 86, 130), (1290, 78, 160)), .45, "#fff", "#e3eef6")
     + sky(((210, 124, 230), (690, 116, 170), (1060, 138, 260), (1480, 128, 190)), .65, "#fff", "#dbe9f3")
     + sky(((-60, 188, 280), (500, 186, 330), (980, 192, 200), (1300, 184, 240)), .82, "#fff", "#d3e4f0"))
