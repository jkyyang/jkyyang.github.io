"""Shrink VisNARN's rail graph to the Class I main lines the homepage map draws and routes over.

Usage: python3 scripts/build_rail_network.py ~/Documents/VisNARN/public/data <folder with land.json and lakes.json>
Writes public/rail/network.svg (the drawing), network.json (the graph) and land.svg (the coast and big lakes).
Sources: North American Rail Network Lines, US Bureau of Transportation Statistics; Natural Earth 1:50m
(ne_50m_land.geojson and ne_50m_lakes.geojson, public domain).
"""
import json
import math
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np

SRC = Path(sys.argv[1]).expanduser()
COAST = Path(sys.argv[2]).expanduser()
OUT = Path(__file__).resolve().parent.parent / "public/rail"
CARRIERS = ["BNSF", "UP", "CSX", "NS", "CN", "CPKC"]  # bit order in graph.bin
MERGE_KM = 6      # junctions closer than this become one point
STUB_KM = 60      # dead ends shorter than this are dropped
TOLERANCE = 0.35  # line simplification, in drawing units
WIDTH = 1000
CITIES = {  # San Francisco is the end of the main line, across the bay in Oakland
    "Vancouver": (-123.1, 49.27), "Calgary": (-114.06, 51.04), "Edmonton": (-113.5, 53.55),
    "Winnipeg": (-97.14, 49.89), "Mississauga": (-79.64, 43.59), "Toronto": (-79.38, 43.65),
    "Montreal": (-73.57, 45.5), "Halifax": (-63.57, 44.65), "Seattle": (-122.33, 47.6),
    "San Francisco": (-122.27, 37.8), "Los Angeles": (-118.24, 34.05), "Denver": (-104.99, 39.75),
    "Chicago": (-87.65, 41.85), "Kansas City": (-94.58, 39.1), "Dallas": (-96.8, 32.78),
    "Houston": (-95.36, 29.76), "New Orleans": (-90.07, 29.95), "Atlanta": (-84.39, 33.75),
    "Miami": (-80.2, 25.78), "New York": (-74.05, 40.73),
}


def project(lon, lat):
    """Mercator, as on most web maps, so a great-circle flight shows its familiar curve."""
    return np.radians(lon), -np.log(np.tan(np.pi / 4 + np.radians(lat) / 2))


def simplify(points):
    if len(points) < 3:
        return points
    (x0, y0), (x1, y1) = points[0], points[-1]
    length = math.hypot(x1 - x0, y1 - y0)
    far, where = 0, 0
    for i, (x, y) in enumerate(points[1:-1], 1):
        d = (abs((x1 - x0) * (y0 - y) - (x0 - x) * (y1 - y0)) / length if length
             else math.hypot(x - x0, y - y0))
        if d > far:
            far, where = d, i
    if far <= TOLERANCE:
        return [points[0], points[-1]]
    return simplify(points[:where + 1])[:-1] + simplify(points[where:])


def read():
    raw = (SRC / "graph.bin").read_bytes()
    n, e = np.frombuffer(raw, np.uint32, 2)
    at = 8

    def take(kind, count):
        nonlocal at
        out = np.frombuffer(raw, kind, count, at)
        at += out.nbytes
        return out
    lonlat, main = take(np.float32, n * 2).reshape(-1, 2), take(np.uint8, n)
    at += -at % 4
    u, v, km, mask = take(np.uint32, e), take(np.uint32, e), take(np.float32, e), take(np.uint8, e)
    take(np.uint16, e), take(np.uint16, e), take(np.uint16, e)
    flags = take(np.uint8, e)
    return lonlat.astype(float), main, u, v, km, mask & 63, flags


class Graph:
    def __init__(self):
        self.edges, self.at, self.next = {}, defaultdict(set), 0

    def add(self, a, b, km, mask, pts):
        if a == b:
            return
        for i in list(self.at[a] & self.at[b]):  # parallel track, same railroads: keep the shorter
            if self.edges[i][3] == mask:
                if self.edges[i][2] <= km:
                    return
                self.drop(i)
        self.edges[self.next] = (a, b, km, mask, pts)
        self.at[a].add(self.next)
        self.at[b].add(self.next)
        self.next += 1

    def drop(self, i):
        a, b, *_ = edge = self.edges.pop(i)
        self.at[a].discard(i)
        self.at[b].discard(i)
        return edge

    def tidy(self, keep):
        """Remove stubs and join the two edges at every plain point along a line."""
        todo = list(self.at)
        while todo:
            n = todo.pop()
            if n in keep:
                continue
            ids = list(self.at[n])
            if len(ids) == 1 and self.edges[ids[0]][2] < STUB_KM:
                a, b, *_ = self.drop(ids[0])
                todo.append(b if a == n else a)
            elif len(ids) == 2 and self.edges[ids[0]][3] == self.edges[ids[1]][3]:
                a, _, k1, m, p1 = self.oriented(ids[0], end=n)
                _, b, k2, _, p2 = self.oriented(ids[1], start=n)
                self.drop(ids[0]), self.drop(ids[1])
                self.add(a, b, k1 + k2, m, p1 + p2[1:])
                todo += [a, b]

    def oriented(self, i, start=None, end=None):
        a, b, km, mask, pts = self.edges[i]
        return (b, a, km, mask, pts[::-1]) if b == start or a == end else (a, b, km, mask, pts)

    def merge_close(self, keep, xy):
        """Collapse edges shorter than MERGE_KM, so a yard throat becomes one junction."""
        for i in sorted(self.edges, key=lambda i: self.edges[i][2]):
            if i not in self.edges or self.edges[i][2] >= MERGE_KM:
                continue
            a, b, *_ = self.drop(i)
            if b in keep:
                a, b = b, a
            if b in keep:
                continue
            for j in list(self.at[b]):
                _, c, km, mask, pts = self.oriented(j, start=b)
                self.drop(j)
                self.add(a, c, km, mask, [xy[a]] + pts[1:])


lonlat, main, u, v, km, mask, flags = read()
x, y = project(lonlat[:, 0], lonlat[:, 1])
use = np.flatnonzero((mask > 0) & ((flags & 1) == 0) & (main[u] > 0) & (main[v] > 0))

parent = {}


def root(n):
    while parent.setdefault(n, n) != n:
        parent[n] = parent[parent[n]]
        n = parent[n]
    return n


for i in use:
    parent[root(int(u[i]))] = root(int(v[i]))
sizes = defaultdict(int)
for n in list(parent):
    sizes[root(n)] += 1
biggest = max(sizes, key=sizes.get)
nodes = np.array([n for n in parent if root(n) == biggest])
inside = set(nodes.tolist())

x0, x1, y0, y1 = x[nodes].min(), x[nodes].max(), y[nodes].min(), y[nodes].max()
scale = (WIDTH - 20) / (x1 - x0)
xy = np.stack([(x - x0) * scale + 10, (y - y0) * scale + 10], 1).tolist()
height = math.ceil((y1 - y0) * scale + 20)

cities = {}
for name, (lon, lat) in CITIES.items():
    d = np.hypot((lonlat[nodes, 0] - lon) * math.cos(math.radians(lat)), lonlat[nodes, 1] - lat) * 111.2
    print(f"{name}: {d.min():.0f} km from a main line")
    if d.min() < 40:
        cities[name] = int(nodes[d.argmin()])

g, keep = Graph(), set(cities.values())
for i in use:
    a, b = int(u[i]), int(v[i])
    if a in inside:
        g.add(a, b, float(km[i]), int(mask[i]), [xy[a], xy[b]])
g.tidy(keep)
for _ in range(3):
    g.merge_close(keep, xy)
    g.tidy(keep)

index, edges = {}, []
for a, b, length, m, pts in g.edges.values():
    line = [round(c * 10) for p in simplify(pts) for c in p]
    edges.append([index.setdefault(a, len(index)), index.setdefault(b, len(index)), round(length), m, line])
OUT.mkdir(parents=True, exist_ok=True)
(OUT / "network.json").write_text(json.dumps({
    "width": WIDTH, "height": height, "carriers": CARRIERS, "nodes": len(index),
    "projection": {"x0": x0 - 10 / scale, "y0": y0 - 10 / scale, "scale": scale},
    "cities": {k: [index[n], *(round(c, 1) for c in xy[n]), *CITIES[k]] for k, n in sorted(cities.items())},
    "edges": edges}, separators=(",", ":")))
d = "".join("M" + " ".join(f"{c / 10:g}" for c in e[4]) for e in edges)
(OUT / "network.svg").write_text(
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {height}"><path fill="none" stroke="#fff" '
    f'stroke-width="1.1" stroke-linejoin="round" d="{d}"/></svg>')
print(len(index), "nodes", len(edges), "edges", height, "high")


# The land behind the tracks, cut to the part of the world the page can show. West of 141 W is Alaska, which would
# lie under the intro text.
WEST, EAST = (math.radians(-141) - x0) * scale + 10, 1900
NORTH, SOUTH = -300, 1400


def cut(points):
    """Sutherland-Hodgman against the four sides."""
    for axis, limit, sign in ((0, WEST, 1), (0, EAST, -1), (1, NORTH, 1), (1, SOUTH, -1)):
        out = []
        for i, q in enumerate(points):
            p = points[i - 1]
            p_in, q_in = (p[axis] - limit) * sign >= 0, (q[axis] - limit) * sign >= 0
            if p_in != q_in:
                t = (limit - p[axis]) / (q[axis] - p[axis])
                out.append(tuple(p[k] + (q[k] - p[k]) * t for k in (0, 1)))
            if q_in:
                out.append(q)
        points = out
    return points


def outline(name, smallest):
    d = ""
    for feature in json.loads((COAST / name).read_text())["features"]:
        shape = feature["geometry"]
        for polygon in shape["coordinates"] if shape["type"] == "MultiPolygon" else [shape["coordinates"]]:
            for ring in polygon:
                lon, lat = np.array(ring)[:, :2].T
                px, py = project(lon, np.clip(lat, -80, 80))
                points = cut(list(zip((px - x0) * scale + 10, (py - y0) * scale + 10)))
                if len(points) < 3:
                    continue
                area = abs(sum(points[i - 1][0] * q[1] - q[0] * points[i - 1][1] for i, q in enumerate(points))) / 2
                if area < smallest:
                    continue
                half = len(points) // 2  # a ring starts where it ends, so simplify it as two halves
                line = simplify(points[:half + 1])[:-1] + simplify(points[half:] + points[:1])[:-1]
                d += "M" + " ".join(f"{c:.1f}" for p in line for c in p) + "z"
    return d


land = outline("land.json", 40)
(OUT / "land.svg").write_text(
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{WEST:.0f} {NORTH} {EAST - WEST:.0f} {SOUTH - NORTH}">'
    f'<defs><path id="land" fill-rule="evenodd" d="{land}"/></defs>'
    # Shallow water, the side of the land, then its top.
    f'<use href="#land" y="9" fill="#2f74dd" stroke="#2f74dd" stroke-width="16" stroke-linejoin="round"/>'
    f'<use href="#land" y="9" fill="#174a31"/><use href="#land" y="4.5" fill="#1c5a3b"/><use href="#land" fill="#2b7a52"/>'
    f'<path fill="#0b48a8" d="{outline("lakes.json", 350)}"/></svg>')
print("land.svg", (OUT / "land.svg").stat().st_size // 1000, "KB")
