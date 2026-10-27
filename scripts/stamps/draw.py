"""Draw the city stamps.

Usage: python3 scripts/stamps/draw.py [slug ...]
Writes public/art/stamps/<slug>.svg for the named cities, or for all of them.
Every other module here is a group of cities: each public function draws one, new_york() draws new-york.
"""
import importlib
import inspect
import sys
from pathlib import Path

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

cities = {}
for file in sorted(HERE.glob("*.py")):
    if file.stem in ("base", "draw"):
        continue
    module = importlib.import_module(file.stem)
    for name, draw in inspect.getmembers(module, inspect.isfunction):
        if draw.__module__ == file.stem and not name.startswith("_"):
            cities[name.replace("_", "-")] = draw

wanted = sys.argv[1:] or sorted(cities)
unknown = [slug for slug in wanted if slug not in cities]
if unknown:
    sys.exit(f"No drawing for {', '.join(unknown)}. There are: {', '.join(sorted(cities))}")
for slug in wanted:
    cities[slug]()
