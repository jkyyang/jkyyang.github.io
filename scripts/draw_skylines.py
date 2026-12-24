"""Draw the city skylines that drift past behind the trains, by day and at night.

Usage: python3 scripts/draw_skylines.py [city ...]
Writes public/art/skylines/<city>.svg and <city>-night.svg, for all cities if none is named.

Each city has its own file in scripts/skylines, with one function of the same name. What they share is in common.py.
"""
import sys
from importlib import import_module
from pathlib import Path

sys.dont_write_bytecode = True  # keeps __pycache__ out of scripts/skylines
from skylines.common import BANK, HEIGHT, WIDTH, finish

OUT = Path(__file__).resolve().parent.parent / "public/art/skylines"
CITIES = ("toronto", "mississauga", "hamilton", "chicago", "vancouver", "hongkong", "shanghai", "chongqing", "chengdu", "lanzhou")


def main(names):
    OUT.mkdir(parents=True, exist_ok=True)
    for name in names or CITIES:
        # Only the cities asked for are loaded, so a fault in one never stops another.
        drawing = getattr(import_module(f"skylines.{name}"), name)()
        for night in (False, True):
            svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {HEIGHT + BANK}">{finish(drawing, night)}</svg>\n'
            file = OUT / f"{name}{'-night' if night else ''}.svg"
            file.write_text(svg)
            print(f"{file.name}: {len(svg) / 1024:.1f} kB, {svg.count('<') - 2} elements")


if __name__ == "__main__":
    main(sys.argv[1:])
