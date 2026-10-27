import { airports } from "../data/airports.ts";
import type { Network } from "./rail.ts";

const EARTH_KM = 6371;
const STEPS = 48;
/** On a map this small an airport would sit on top of its city. It is drawn at least this far out, in the true direction. */
const APART = 20;
const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** Mercator, the same as scripts/build_rail_network.py. The two must match. Angles are in radians. */
function project({ x0, y0, scale }: Network["projection"], lon: number, lat: number) {
  return [(lon - x0) * scale, (-Math.log(Math.tan(Math.PI / 4 + lat / 2)) - y0) * scale];
}

/** Where a city's airport is drawn. */
export function airportAt(network: Network, city: string): [number, number] {
  const { code, lon, lat } = airports[city];
  const [ax, ay] = project(network.projection, rad(lon), rad(lat));
  // Cities that share an airport share its place on the map.
  const owner = Object.keys(airports).find((name) => airports[name].code === code)!;
  const [, x, y] = network.cities[owner];
  const far = Math.hypot(ax - x, ay - y) || 1;
  const out = Math.max(far, APART) / far;
  return [x + (ax - x) * out, y + (ay - y) * out];
}

/** The shortest way over the globe between the airports of two cities. */
export function flight(network: Network, from: string, to: string): { km: number; path: string } {
  const [a, b] = [from, to].map((city) => {
    const [l, p] = [rad(airports[city].lon), rad(airports[city].lat)];
    return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)];
  });
  const angle = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));

  const line = Array.from({ length: STEPS + 1 }, (_, i) => {
    const wa = Math.sin((1 - i / STEPS) * angle);
    const wb = Math.sin((i / STEPS) * angle);
    const [x, y, z] = a.map((v, axis) => (v * wa + b[axis] * wb) / Math.sin(angle));
    return project(network.projection, Math.atan2(y, x), Math.asin(z));
  });
  // Meet the airports where they are drawn.
  const [start, end] = [airportAt(network, from), airportAt(network, to)];
  const shift = [0, 1].map((axis) => [start[axis] - line[0][axis], end[axis] - line[STEPS][axis]]);
  const points = line.map((point, i) =>
    point.map((v, axis) => (v + shift[axis][0] * (1 - i / STEPS) + shift[axis][1] * (i / STEPS)).toFixed(1)).join(" "),
  );
  return { km: angle * EARTH_KM, path: `M${points.join("L")}` };
}
