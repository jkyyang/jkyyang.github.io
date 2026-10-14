import type { Network } from "./rail.ts";

const EARTH_KM = 6371;
const STEPS = 48;
const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** The shortest way over the globe between two cities. */
export function flight(network: Network, from: string, to: string): { km: number; path: string } {
  const [a, b] = [from, to].map((city) => {
    const [, , , lon, lat] = network.cities[city];
    const [l, p] = [rad(lon), rad(lat)];
    return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)];
  });
  const angle = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const { x0, y0, scale } = network.projection;

  const points = Array.from({ length: STEPS + 1 }, (_, i) => {
    const wa = Math.sin((1 - i / STEPS) * angle);
    const wb = Math.sin((i / STEPS) * angle);
    const [x, y, z] = a.map((v, axis) => (v * wa + b[axis] * wb) / Math.sin(angle));
    // Mercator, the same as scripts/build_rail_network.py. The two must match.
    const px = (Math.atan2(y, x) - x0) * scale;
    const py = (-Math.log(Math.tan(Math.PI / 4 + Math.asin(z) / 2)) - y0) * scale;
    return `${px.toFixed(1)} ${py.toFixed(1)}`;
  });
  return { km: angle * EARTH_KM, path: `M${points.join("L")}` };
}
