import { vehicleById, vehicles, type Vehicle } from "@/data/vehicles";
import { flight } from "./flight";
import { findRoute, type Network } from "./rail";
import { makeTrack, type Track } from "./track";

type Role = Vehicle["role"];
type Kind = Vehicle["kind"];

/** Someone or something waiting in a city. */
export interface Order {
  id: number;
  name: string;
  from: string;
  to: string;
  /** Hours allowed. Late orders earn half. */
  within: number;
  pay: number;
}

/** An order on its way. */
export interface Service {
  id: number;
  vehicle: string;
  order: Order;
  /** The hour of the round it left in. */
  began: number;
}

export interface Trip {
  track: Track;
  km: number;
  hours: number;
  cost: number;
}

/** What an order pays. The money is made up. Speeds and costs belong to each vehicle: src/data/vehicles.ts. */
const PAY: Record<Role, { base: number; perKm: number }> = {
  passenger: { base: 200, perKm: 0.25 },
  freight: { base: 250, perKm: 0.25 },
  private: { base: 500, perKm: 0.75 },
};
export const HOURS_PER_SECOND = 1;
/** A round, in hours. The leaderboard's service knows it by this number. */
export const ROUND = 120;
/** The clock before the first order: it lands half a second after it appears. */
export const LANDING = -0.5;
/** Money at the start. */
export const BALANCE = 1000;
export const MAX_RUNNING = 5;
export const MAX_WAITING = 3;

const people = {
  passenger: ["Students", "Skiers", "Hockey fans", "Tourists", "A family", "A band"],
  private: ["A film star", "An executive", "A surgeon", "A chef"],
};

/** What each city ships. The rest send parcels. */
const freight: Record<string, string> = {
  Vancouver: "Salmon", Winnipeg: "Wheat", Halifax: "Lobster", Miami: "Oranges", Seattle: "Coffee", Houston: "Spacesuits",
  Mississauga: "Medicine", Toronto: "Books", Montreal: "Bagels", "New Orleans": "Trumpets",
};

/** Any vehicle can take any order. */
export const fleet: Record<Kind, Vehicle[]> = {
  train: vehicles.filter((v) => v.kind === "train"),
  plane: vehicles.filter((v) => v.kind === "plane"),
};
const speeds = fleet.train.map((v) => v.speed);

const routes = new Map<string, { track: Track; km: number } | null>();

function routeFor(network: Network, kind: Kind, from: string, to: string) {
  const key = `${kind}|${from}|${to}`;
  let route = routes.get(key);
  if (route === undefined) {
    const found = kind === "train" ? findRoute(network, from, to) : flight(network, from, to);
    route = found && { track: makeTrack(found.path), km: found.km };
    routes.set(key, route);
  }
  return route;
}

export function planTrip(network: Network, vehicle: Vehicle, { from, to }: Pick<Order, "from" | "to">): Trip | null {
  const route = routeFor(network, vehicle.kind, from, to);
  return route && {
    ...route,
    hours: route.km / vehicle.speed,
    cost: Math.round((route.km * vehicle.perKm) / 10) * 10,
  };
}

export const serviceTrip = (network: Network, { vehicle, order }: Service) =>
  planTrip(network, vehicleById(vehicle), order);

const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];
const ROLES: Role[] = ["freight", "passenger", "private"];

/**
 * The next order. `room` is what an order's tag needs on this screen, in map units: it lands clear of the others.
 */
export function nextOrder(network: Network, id: number, waiting: Order[], room: { w: number; h: number }): Order {
  const place = (city: string) => network.cities[city];
  const clear = (a: string, b: string) =>
    Math.abs(place(a)[1] - place(b)[1]) > room.w || Math.abs(place(a)[2] - place(b)[2]) > room.h;
  const cities = Object.keys(network.cities);
  const open = cities.filter((city) => waiting.every((o) => clear(city, o.from)));
  const from = id === 1 ? "Vancouver" : pick(open.length ? open : cities);
  const far = cities.filter((city) => city !== from && flight(network, from, city).km > 900);
  const to = id === 1 ? "Mississauga" : pick(far);

  const role = ROLES[(id - 1) % ROLES.length];
  const name = role === "freight" ? (freight[from] ?? "Parcels") : pick(people[role]);

  const { km } = routeFor(network, "train", from, to)!;
  // Some orders are too urgent for any train. The rest are timed for one train, so slower ones come late.
  const urgent = id !== 1 && Math.random() < (role === "private" ? 0.75 : 0.45);
  const hours = urgent
    ? (km / Math.max(...speeds)) * (0.4 + Math.random() * 0.4)
    : (km / (id === 1 ? Math.min(...speeds) : pick(speeds))) * 1.08;
  const { base, perKm } = PAY[role];
  return {
    id, name, from, to,
    within: Math.max(8, Math.ceil(hours)),
    pay: Math.round((base + km * perKm) / 10) * 10,
  };
}

export const isLate = (order: Order, hours: number) => Math.round(hours) > order.within;
export const earned = (order: Order, hours: number) => (isLate(order, hours) ? order.pay / 2 : order.pay);
