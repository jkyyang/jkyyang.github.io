"""Draw the city skylines behind the trains, by day and at night, and what lives in them.

Usage: python3 scripts/draw_skylines.py [city ...]
Writes to public/art/skylines, for all cities if none is named:
  <city>.svg, <city>-night.svg                 the whole picture
  <city>-still.svg, <city>-still-night.svg     the same without what moves by itself, only for a city where that shows at rest
  <city>-dark.svg, -w1.svg, -w2.svg, -mark.svg the night in layers for the evening: no lights, two waves of windows, the landmarks' lights
  live/<city>.svg, live/<city>-night.svg       what moves by itself, each cropped to its own box; live/<city>-2.svg is the next one
And for all cities the table src/data/skylines.ts, which says where all of it goes.

Each city has its own file in scripts/skylines, with one function of the same name. What they share is in common.py,
and evening.py takes the night apart.
"""
import json
import sys
from importlib import import_module
from pathlib import Path

sys.dont_write_bytecode = True  # keeps __pycache__ out of scripts/skylines
from skylines.common import BANK, HEIGHT, WIDTH, finish, living, still
from skylines.evening import lights_apart

ROOT = Path(__file__).resolve().parent.parent
OUT, TABLE = ROOT / "public/art/skylines", ROOT / "src/data/skylines.ts"
# In the order of the visit: the name, and the middle of the best 660 units of the drawing, which is what a computer and a phone show at once.
CITIES = {
    "toronto": ("Toronto", 740),
    "mississauga": ("Mississauga", 955),
    "hamilton": ("Hamilton", 980),
    "chicago": ("Chicago", 1050),
    "vancouver": ("Vancouver", 950),
    "hongkong": ("Hong Kong", 805),
    "shanghai": ("Shanghai", 800),
    "chongqing": ("Chongqing", 1040),
    "chengdu": ("Chengdu", 1030),
    "lanzhou": ("Lanzhou", 875),
}
HEAD = f"""/** Written by scripts/draw_skylines.py: change the drawings, not this file. All numbers are in units of a drawing, {WIDTH} by {HEIGHT + BANK}, from its top left. */

/** Left, top, width, height. */
type Box = [number, number, number, number];

/** Something that lives in a city: /art/skylines/live/<file>.svg, and <file>-night.svg. */
export type Living = {{
  file: string;
  /** Where it rests. */
  box: Box;
  /** It is seen only inside this box. */
  window?: Box;
  /** It lies behind the picture of the city. The others lie over it, in their order. */
  behind?: true;
  /** One round. Without it the thing stands, in front of the one before it. */
  seconds?: number;
  /** Where it is during a round: the share of the time, units right and units down from its resting place. Without it the thing turns once against the clock. */
  path?: [number, number, number][];
  /** How it goes from one point of the path to the next. */
  ease?: string;
}};

export type Skyline = {{
  name: string;
  /** /art/skylines/<file>.svg is the whole picture, with what lives there at rest. Also -night, and -dark, -w1, -w2 and -mark, which together are the still night. */
  file: string;
  /** The picture to lay `living` over, and -night: the whole one where nothing of it shows at rest. */
  still: string;
  /** The middle of its best part. */
  middle: number;
  living: Living[];
}};

"""


def draw(name):
    # Only the cities asked for are loaded, so a fault in one never stops another.
    return getattr(import_module(f"skylines.{name}"), name)()


def parts(name, drawing):
    """What lives in a city: [(file, facts, drawing)]."""
    return [(name + (f"-{i}" if i > 1 else ""), facts, svg) for i, (facts, svg) in enumerate(living(drawing), 1)]


def shows_at_rest(drawing):
    """Whether the whole picture has anything in it that moves by itself."""
    return finish(still(drawing), True) != finish(drawing, True)


def save(name, body, box=(0, 0, WIDTH, HEIGHT + BANK)):
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{" ".join(f"{v:g}" for v in box)}">{body}</svg>\n'
    (OUT / f"{name}.svg").write_text(svg)
    print(f"{name}.svg: {len(svg) / 1024:.1f} kB, {svg.count('<') - 2} elements")


def literal(facts):
    return ", ".join(f"{key}: {json.dumps(value)}" for key, value in facts.items())


def table(drawings):
    rows = ""
    for name, drawing in drawings.items():
        title, middle = CITIES[name]
        city = {"name": title, "file": name, "still": f"{name}-still" if shows_at_rest(drawing) else name, "middle": middle}
        lives = "".join(f"\n      {{ {literal({'file': file, **facts})} }}," for file, facts, _ in parts(name, drawing))
        rows += f"  {{ {literal(city)}, living: [{lives + chr(10) + '    ' if lives else ''}] }},\n"
    return f"{HEAD}/** In the order of the visit. */\nexport const skylines: Skyline[] = [\n{rows}];\n"


def main(names):
    (OUT / "live").mkdir(parents=True, exist_ok=True)
    drawings = {}
    for name in names or CITIES:
        drawing = drawings[name] = draw(name)
        for night, end in ((False, ""), (True, "-night")):
            save(name + end, finish(drawing, night))
            if shows_at_rest(drawing):
                save(f"{name}-still{end}", finish(still(drawing), night))
            for file, facts, svg in parts(name, drawing):
                save(f"live/{file}{end}", finish(svg, night), facts["box"])
        for file, layer in lights_apart(name, drawing).items():
            save(file, layer)
    TABLE.write_text(table({name: drawings.get(name) or draw(name) for name in CITIES}))


if __name__ == "__main__":
    main(sys.argv[1:])
