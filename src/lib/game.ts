import { vehicleById, type Vehicle } from "@/data/vehicles";
import { flight } from "./flight";
import { findRoute, type Network } from "./rail";
import { makeTrack, type Track } from "./track";

/** Something to carry from one city to another, for pay. */
export interface Job {
  cargo: string;
  from: string;
  to: string;
  /** Hours allowed. Late cargo earns half. */
  within: number;
  pay: number;
}

/** A vehicle on the map. With a job it goes once and is paid; without one it shuttles, as company on the map. */
export interface Service {
  id: number;
  vehicle: string;
  from: string;
  to: string;
  job?: Job;
  /** How far along it starts, 0 to 1. */
  head?: number;
}

export interface Trip {
  track: Track;
  km: number;
  hours: number;
  cost: number;
}

/** Averages, the same for every train and every plane. The money is made up. */
const RULES = {
  train: { speed: 80, perKm: 0.05 },
  plane: { speed: 800, perKm: 0.2 },
};
export const HOURS_PER_SECOND = 1;
export const MAX_RUNNING = 4;

export const firstServices: Service[] = [
  { id: 1, vehicle: "amtrak", from: "Los Angeles", to: "Chicago", head: 0.55 },
  { id: 2, vehicle: "aircanada", from: "Montreal", to: "San Francisco", head: 0.3 },
];

export const firstJob: Job = { cargo: "Salmon", from: "Vancouver", to: "Mississauga", within: 60, pay: 1280 };

/** What each city sends. */
const CARGO: Record<string, string> = {
  Atlanta: "Peaches", Calgary: "Beef", Chicago: "Popcorn", Dallas: "Boots", Denver: "Skis", Edmonton: "Canola",
  Halifax: "Lobster", Houston: "Spacesuits", "Kansas City": "Barbecue", "Los Angeles": "Film reels",
  Miami: "Oranges", Mississauga: "Medicine", Montreal: "Bagels", "New Orleans": "Trumpets",
  "New York": "Newspapers", "San Francisco": "Sourdough", Seattle: "Coffee", Toronto: "Books", Vancouver: "Salmon",
  Winnipeg: "Wheat",
};

const known = new Map<string, Trip | null>();

export function planTrip(network: Network, kind: Vehicle["kind"], from: string, to: string): Trip | null {
  const key = `${kind}|${from}|${to}`;
  let trip = known.get(key);
  if (trip === undefined) {
    const route = kind === "train" ? findRoute(network, from, to) : flight(network, from, to);
    const { speed, perKm } = RULES[kind];
    trip = route && {
      track: makeTrack(route.path),
      km: route.km,
      hours: route.km / speed,
      cost: Math.round((route.km * perKm) / 10) * 10,
    };
    known.set(key, trip);
  }
  return trip;
}

export const serviceTrip = (network: Network, { vehicle, from, to }: Service) =>
  planTrip(network, vehicleById(vehicle).kind, from, to);

const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];

/** The next job starts somewhere new. Half of them are too urgent for a train. */
export function nextJob(network: Network, last: Job): Job {
  const cities = Object.keys(network.cities).filter((city) => city !== last.from && city !== last.to);
  const from = pick(cities);
  const far = cities.filter((city) => city !== from && flight(network, from, city).km > 900);
  const to = pick(far);
  const rail = planTrip(network, "train", from, to);
  if (!rail) return firstJob;
  const slack = Math.random() < 0.5 ? 0.35 + Math.random() * 0.4 : 1.15 + Math.random() * 0.4;
  return {
    cargo: CARGO[from] ?? "Parcels",
    from,
    to,
    within: Math.max(8, Math.round(rail.hours * slack)),
    pay: Math.round((200 + rail.km * 0.25) / 10) * 10,
  };
}

/** What a job earns for a trip of this many hours. */
export const earned = (job: Job, hours: number) => (Math.round(hours) <= job.within ? job.pay : job.pay / 2);
