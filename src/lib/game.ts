import { vehicleById } from "@/data/vehicles";
import { flight } from "./flight";
import { findRoute, type Network } from "./rail";
import { makeTrack, type Track } from "./track";

/** One vehicle shuttling between two cities. `head` is how far along its first trip it starts, 0 to 1. */
export interface Service {
  id: number;
  vehicle: string;
  from: string;
  to: string;
  head: number;
}

export interface Trip {
  track: Track;
  km: number;
  hours: number;
  /** Railroads, for a train. */
  carriers: string[];
  /** Cities passed on the way, with their share of the distance. */
  stops: { city: string; at: number }[];
}

/** Door-to-door averages, the same for every train and every plane. */
export const SPEED = { train: 80, plane: 800 };
export const HOURS_PER_SECOND = 2 / 3;
export const MAX_SERVICES = 10;

export const firstServices: Service[] = [
  { id: 1, vehicle: "amtrak", from: "Los Angeles", to: "Chicago", head: 0.55 },
  { id: 2, vehicle: "aircanada", from: "Montreal", to: "San Francisco", head: 0.3 },
  { id: 3, vehicle: "acela", from: "Miami", to: "New York", head: 0.4 },
  { id: 4, vehicle: "united", from: "Atlanta", to: "Seattle", head: 0.6 },
  { id: 5, vehicle: "via", from: "Vancouver", to: "Mississauga", head: 0 },
];

export const tripKey = ({ vehicle, from, to }: Service) => `${vehicleById(vehicle).kind}|${from}|${to}`;

const known = new Map<string, Trip | null>();

export function planTrip(network: Network, service: Service): Trip | null {
  const key = tripKey(service);
  if (!known.has(key)) known.set(key, plan(network, service));
  return known.get(key) ?? null;
}

function plan(network: Network, { vehicle, from, to }: Service): Trip | null {
  if (from === to) return null;
  const { kind } = vehicleById(vehicle);
  const route = kind === "train" ? findRoute(network, from, to) : flight(network, from, to);
  if (!route?.path) return null;
  const track = makeTrack(route.path);
  return {
    track,
    km: route.km,
    hours: route.km / SPEED[kind],
    carriers: "carriers" in route ? (route.carriers as string[]) : [],
    stops: kind === "train" ? stopsOn(network, track, from, to) : [],
  };
}

function stopsOn(network: Network, track: Track, from: string, to: string) {
  const last = track.xs.length - 1;
  const stops = Object.entries(network.cities)
    .filter(([city]) => city !== from && city !== to)
    .map(([city, [, x, y]]) => {
      let [near, at] = [Infinity, 0];
      track.xs.forEach((tx, i) => {
        const d = Math.hypot(tx - x, track.ys[i] - y);
        if (d < near) [near, at] = [d, i / last];
      });
      return { city, at, near };
    })
    .filter((stop) => stop.near < 5)
    .sort((a, b) => a.at - b.at);
  // Names need room on the journey line, so skip a city too close to the last one kept.
  const kept: { city: string; at: number }[] = [];
  for (const { city, at } of stops) {
    if (at - (kept.at(-1)?.at ?? 0) > 0.17 && at < 0.78) kept.push({ city, at });
  }
  return kept;
}
