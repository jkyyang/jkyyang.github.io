"""Draw the trains that run along the bottom of the homepage's first screen.

Usage: python3 scripts/draw_trains.py
Writes public/art/trains/<id>.svg. Each train faces right and ends at the right edge. They are long enough to
cross an ultra-wide screen. Liveries follow the real trains, without their logos.
"""
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "public/art/trains"
WIDTH, RAIL = 4200, 109
INK, GLASS, STEEL = "#0e1a30", "#23324d", "#c3cbd6"


def rect(x, y, w, h, fill, rx=0):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}"' + (f' rx="{rx}"' if rx else "") + "/>"


def path(d, fill):
    return f'<path fill="{fill}" d="{d}"/>'


def windows(x, y, w, h, count, gap, fill=GLASS):
    return "".join(rect(x + i * (w + gap), y, w, h, fill, 2) for i in range(count))


def bogie(x, r=9):
    y = RAIL - r - 1
    wheels = "".join(f'<circle cx="{x + d}" cy="{y}" r="{r}" fill="#33415a" stroke="{STEEL}" stroke-width="2.5"/>'
                     for d in (0, 42))
    return rect(x - 13, 88, 68, 7, INK) + wheels


def clip(name, shape, inside):
    return f'<clipPath id="{name}"><path d="{shape}"/></clipPath><g clip-path="url(#{name})">{inside}</g>'


def coach(paint, w=330, top=20):
    """A single-level coach. `paint` fills the body."""
    shape = f"M0 {top + 8}q0-8 8-8h{w - 16}q8 0 8 8v52q0 6-6 6H6q-6 0-6-6z"
    return (rect(-10, 78, 12, 5, INK) + rect(20, 85, w - 40, 6, "#4d586b") + clip("coach-body", shape, paint)
            + bogie(48) + bogie(w - 90))


def charger(paint, face=INK):
    """A Siemens Charger, the locomotive VIA, Ontario Northland, Amtrak and Brightline share."""
    shape = "M0 86V20q0-6 6-6h238q34 2 58 22 24 19 32 40 2 10-6 10z"
    front = path("M250 14q32 4 54 24 17 14 25 29l-24 1-37-30z", face)
    glass = path("M263 21q22 5 38 19l12 12-16-1-24-19z", "#8fa9cc")
    return (rect(-10, 78, 12, 5, INK) + rect(16, 85, 300, 7, "#33415a") + clip("loco-body", shape, paint + front + glass)
            + rect(224, 30, 17, 20, GLASS, 2) + path("M312 84h24l-7 14h-14z", INK)
            + '<circle cx="325" cy="72" r="4" fill="#fff"/>' + bogie(48, 10) + bogie(236, 10))


def grille(color):
    return "".join(rect(28 + i * 8, 28, 4, 20, color) for i in range(10))


def train(name, loco, car, loco_width=338, car_width=330, gap=10, extra=""):
    count = (WIDTH - loco_width) // (car_width + gap) + 1
    start = WIDTH - loco_width - 6
    cars = "".join(f'<use href="#car" x="{start - (i + 1) * (car_width + gap)}"/>' for i in range(count))
    save(name, f'<defs><g id="car">{car}</g></defs>{extra}{cars}<g transform="translate({start})">{loco}</g>')


def save(name, body):
    rail = rect(0, RAIL, WIDTH, 5, STEEL) + rect(0, RAIL + 5, WIDTH, 16, INK)
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / f"{name}.svg").write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} 130">{rail}{body}</svg>\n')


# VIA Rail, Siemens Venture: greys with a black window band and a yellow arch around the cab.
train("via",
      charger(rect(0, 0, 340, 90, "#8b939e") + path("M0 0h190l-50 90H0z", "#59626e") + grille("#3f4752")
              + path("M212 0h52l-20 40-14 50h-40z", "#ffc72c") + path("M296 90l12-26h40v26z", "#f4f6f8")),
      coach(rect(0, 0, 330, 90, "#a5adb7") + rect(0, 0, 330, 27, "#59626e") + rect(0, 34, 330, 26, "#1d222b")
            + windows(48, 38, 24, 18, 8, 7, "#5b6d86") + rect(0, 66, 330, 4, "#ffc72c")
            + rect(14, 32, 20, 54, "#ffc72c") + rect(18, 38, 12, 20, GLASS, 2)))

# Ontario Northland's Northlander: warm yellow and navy.
NORTH, NAVY = "#f5a623", "#17243f"
train("northlander",
      charger(rect(0, 0, 340, 90, NORTH) + path("M0 26h206l-26 40H0z", NAVY) + rect(0, 0, 250, 19, "#d8dde4")),
      coach(rect(0, 0, 330, 90, NORTH) + rect(0, 0, 330, 26, "#d8dde4") + rect(0, 32, 330, 28, NAVY)
            + path("M210 60h56l-20 30h-56z", NAVY) + windows(48, 37, 24, 18, 8, 7, "#6b7f9e")
            + rect(14, 32, 20, 54, NAVY) + rect(18, 38, 12, 20, "#6b7f9e", 2)))

# Amtrak: silver coaches with red, white and blue bands.
BLUE, RED = "#14467c", "#c8202f"
train("amtrak",
      charger(rect(0, 0, 340, 90, "#d5dae1") + path("M0 0h340v90H232l-44-52H0z", BLUE)
              + path("M0 40h186l40 50h-10l-35-43H0z", RED) + path("M0 48h180l34 42h-6l-31-37H0z", "#fff")),
      coach(rect(0, 0, 330, 90, "#cfd5dd") + rect(0, 32, 330, 28, BLUE) + rect(0, 60, 330, 3, "#fff")
            + rect(0, 63, 330, 5, RED) + rect(0, 73, 330, 1.5, "#a9b2bf") + rect(0, 78, 330, 1.5, "#a9b2bf")
            + windows(48, 37, 24, 18, 8, 7, "#9db4d3") + rect(14, 32, 20, 54, "#b7bfca")
            + rect(18, 38, 12, 20, GLASS, 2)))

# Brightline: white and pale grey with a sweep of yellow.
YELLOW = "#ffe100"
train("brightline",
      charger(rect(0, 0, 340, 90, "#eef0f2") + path("M70 0h130l-60 90H10z", YELLOW)
              + "".join(rect(28 + i * 8, 28, 3, 20, "#c9ced6") for i in range(4)), "#2a2d33"),
      coach(rect(0, 0, 330, 90, "#eef0f2") + rect(0, 0, 330, 27, "#9aa3af") + path("M190 20h70l-46 70h-70z", YELLOW)
            + rect(40, 34, 280, 24, "#2a2d33", 6) + windows(50, 38, 26, 16, 8, 8, "#6d7b8f")
            + rect(14, 32, 18, 54, "#2a2d33") + rect(17, 38, 12, 20, "#6d7b8f", 2)))

# Amtrak's NextGen Acela: a long white nose, a teal roof and a red sill.
TEAL = "#2c6d8f"
acela_nose = "M0 86V20h176q44 2 84 26 46 16 74 30 8 10-6 10z"
train("acela",
      rect(-10, 78, 12, 5, INK) + rect(16, 85, 290, 6, "#4d586b")
      + clip("nose", acela_nose, rect(0, 0, 340, 90, "#f7f8fa") + path("M0 0h176q50 14 88 47l-40-8q-30-9-60-9H0z", TEAL)
             + rect(0, 74, 236, 12, RED) + path("M192 26q34 6 62 22l-22 2q-22-9-40-10z", INK)
             + path("M66 90 118 30h22L92 90z", TEAL)) + rect(150, 38, 17, 40, "#dfe4ea", 2)
      + rect(153, 42, 11, 16, GLASS, 2) + '<circle cx="306" cy="73" r="4" fill="#ffe9a3"/>' + bogie(48) + bogie(212),
      rect(-14, 26, 16, 56, INK) + rect(14, 85, 212, 6, "#4d586b")
      + clip("coach-body", "M0 26q0-6 6-6h228q6 0 6 6v60H0z",
             rect(0, 0, 240, 90, "#f7f8fa") + rect(0, 0, 240, 32, TEAL) + rect(0, 36, 240, 26, "#16324f")
             + windows(40, 40, 24, 17, 6, 7, "#7f9cbb") + rect(0, 74, 240, 12, RED) + rect(12, 36, 18, 46, "#dfe4ea"))
      + bogie(-28), car_width=240, gap=12)

# GO Transit: two-level coaches in white and two greens, led by a cab car.
GO, PINE = "#6cb33f", "#00693e"
bilevel = "M12 6h306l12 20v48l-12 14H12L0 74V26z"
go_paint = (rect(0, 0, 330, 90, "#fff") + rect(0, 50, 330, 40, GO) + rect(0, 46, 330, 5, PINE)
            + path("M0 0h62L40 46v44H0zM330 0h-62l22 46v44h40z", PINE))
go_windows = (windows(74, 18, 27, 19, 6, 4) + windows(74, 60, 27, 19, 6, 4) + rect(12, 38, 18, 18, GLASS, 2)
              + rect(300, 38, 18, 18, GLASS, 2))
go_ends = rect(-12, 80, 14, 5, INK) + bogie(26) + bogie(262)
train("go",
      go_ends + clip("cab-body", "M12 6h300l20 30v44l-8 8H12L0 74V26z",
                     go_paint + path("M286 0h60v90h-38l-10-40z", "#fff") + path("M304 14l24 24v16h-24z", INK))
      + windows(74, 18, 27, 19, 6, 4) + windows(74, 60, 27, 19, 6, 4) + rect(12, 38, 18, 18, GLASS, 2)
      + path("M298 80h34v8h-32z", GO) + '<circle cx="325" cy="68" r="4" fill="#ffe9a3"/>',
      go_ends + clip("coach-body", bilevel, go_paint) + go_windows)

# Rocky Mountaineer: navy and gold, with glass-domed two-level coaches.
DEEP, GOLD = "#14295c", "#d9b25f"
swoosh = path("M0 66q120-34 330-6v5Q120 34 0 74z", GOLD) + path("M0 76q130-32 330-9v4Q130 48 0 81z", "#fff")
train("rocky",
      rect(-10, 78, 12, 5, INK)
      + clip("hood", "M0 86V26h214V12h56v18l10 6h44q10 0 10 10v40z", rect(0, 0, 340, 90, DEEP) + swoosh)
      + "".join(rect(20 + i * 9, 32, 5, 14, "#0b1a3d") for i in range(18)) + rect(222, 18, 16, 15, GLASS, 2)
      + rect(244, 18, 18, 15, "#8fa9cc", 2) + rect(0, 80, 334, 3, "#fff") + rect(278, 33, 56, 2, STEEL)
      + path("M322 82h18l-4 16h-14z", INK) + '<circle cx="330" cy="54" r="4" fill="#ffe9a3"/>'
      + rect(110, 88, 96, 11, "#33415a", 3) + bogie(38, 10) + bogie(244, 10),
      rect(-12, 78, 14, 5, INK)
      + clip("coach-body", "M0 30Q2 6 26 4h278q24 2 26 26v52q0 6-6 6H6q-6 0-6-6z",
             rect(0, 0, 330, 90, DEEP) + rect(0, 0, 330, 40, "#a9c6e6")
             + "".join(rect(18 + i * 33, 0, 3, 40, DEEP) for i in range(10)) + rect(0, 21, 330, 2, DEEP)
             + rect(0, 40, 330, 3, GOLD) + windows(40, 50, 24, 13, 8, 8, "#5f79a6") + rect(0, 72, 330, 3, GOLD))
      + bogie(44) + bogie(244))

# TTC Flexity streetcars: five low modules, red over white, one pole on the wire. They arrive in bunches.
TTC = "#d5202a"


def streetcar():
    out, x = "", 0
    widths = [150, 96, 128, 96, 158]
    for i, w in enumerate(widths):
        last, first = i == 4, i == 0
        shape = (f"M0 34h{w - 28}q16 2 21 24l7 34q0 10-8 10H0z" if last
                 else f"M28 34h{w - 28}v68H8q-8 0-8-10l7-34q5-22 21-24z" if first else f"M0 34h{w}v68H0z")
        paint = (rect(0, 0, w, 110, "#f7f8fa") + rect(0, 0, w, 45, TTC) + rect(0, 45, w, 30, INK) + rect(0, 92, w, 12, TTC)
                 + windows(6 if not first else 24, 48, 20, 23, (w - 22) // 24, 4, "#4b5f80"))
        if last:
            paint += path(f"M{w - 34} 45h50v30h-42z", "#8fa9cc") + path(f"M{w - 42} 34h60v11h-44zM{w - 46} 75h60v30h-52z", TTC)
        if first:
            paint += path("M0 75h36l6 30H0z", TTC)
        if i % 2 == 0:
            cx = w / 2
            paint += rect(cx - 32, 93, 64, 12, "#33415a", 5)
        out += f'<g transform="translate({x})">{clip(f"module-{i}", shape, paint)}'
        if i % 2 == 0:
            out += "".join(f'<circle cx="{w / 2 + d}" cy="102" r="6" fill="{INK}" stroke="{STEEL}" stroke-width="2"/>'
                           for d in (-18, 18))
        out += "</g>"
        x += w
        if not last:
            out += rect(x, 38, 8, 60, "#33415a")
            x += 8
    roof = rect(170, 28, 74, 7, STEEL, 2) + rect(400, 28, 70, 7, STEEL, 2)
    pole = f'<path fill="none" stroke="{INK}" stroke-width="3" d="M322 34l-26-14 18-12h-22 44"/>'
    return pole + roof + out


ends = [WIDTH - 668 - i * 800 for i in range(6)]
save("ttc", f'<defs><g id="car">{streetcar()}</g></defs>' + rect(0, 6, WIDTH, 2, INK)
     + "".join(f'<use href="#car" x="{x}"/>' for x in ends))
print(*sorted(p.name for p in OUT.iterdir()))
