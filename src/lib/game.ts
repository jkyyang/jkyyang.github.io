import { vehicleById, vehicles, type Vehicle } from "@/data/vehicles";
import { flight } from "./flight";
import { findRoute, type Network } from "./rail";
import { makeTrack, type Track } from "./track";

type Role = Vehicle["role"];
type Kind = Vehicle["kind"];

/** Someone or something waiting in a city. Drawings: public/art/orders/<goods>.svg. */
export interface Order {
  id: number;
  role: Role;
  goods: string;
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
  /** Hours already travelled, for a vehicle restored from a save. */
  hours?: number;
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
export const MAX_RUNNING = 5;
export const MAX_WAITING = 4;

const people = {
  passenger: { students: "Students", skiers: "Skiers", hockeyfans: "Hockey fans", tourists: "Tourists", family: "A family", band: "A band" },
  private: { filmstar: "A film star", executive: "An executive", surgeon: "A surgeon", chef: "A chef" },
};

/** What each city ships. The rest send parcels. */
const freight: Record<string, [string, string]> = {
  Vancouver: ["salmon", "Salmon"], Winnipeg: ["wheat", "Wheat"], Halifax: ["lobster", "Lobster"],
  Miami: ["oranges", "Oranges"], Seattle: ["coffee", "Coffee"], Houston: ["spacesuits", "Spacesuits"],
  Mississauga: ["medicine", "Medicine"], Toronto: ["books", "Books"], Montreal: ["bagels", "Bagels"],
  "New Orleans": ["trumpets", "Trumpets"],
};

const fits = (role: Role, kind: Kind) =>
  vehicles.filter((v) => v.kind === kind && v.role === (role === "private" && kind === "train" ? "passenger" : role));

/** The trains and planes that can take each kind of order. */
export const fleet: Record<Role, Record<Kind, Vehicle[]>> = {
  passenger: { train: fits("passenger", "train"), plane: fits("passenger", "plane") },
  freight: { train: fits("freight", "train"), plane: fits("freight", "plane") },
  private: { train: fits("private", "train"), plane: fits("private", "plane") },
};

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

/** The next order. It lands clear of the ones already waiting, and is of the kind least represented. */
export function nextOrder(network: Network, id: number, waiting: Order[]): Order {
  const place = (city: string) => network.cities[city];
  const apart = (a: string, b: string) => Math.hypot(place(a)[1] - place(b)[1], place(a)[2] - place(b)[2]);
  const cities = Object.keys(network.cities);
  const open = cities.filter((city) => waiting.every((o) => apart(city, o.from) > 105));
  const from = id === 1 ? "Vancouver" : pick(open.length ? open : cities);
  const far = cities.filter((city) => city !== from && flight(network, from, city).km > 900);
  const to = id === 1 ? "Mississauga" : pick(far);

  const count = (role: Role) => waiting.filter((o) => o.role === role).length;
  const least = Math.min(...ROLES.map(count));
  const role = id <= 3 ? ROLES[id - 1] : pick(ROLES.filter((r) => count(r) === least));
  const [goods, name] =
    role === "freight" ? (freight[from] ?? ["parcels", "Parcels"]) : pick(Object.entries(people[role]));

  const { km } = routeFor(network, "train", from, to)!;
  const speeds = fleet[role].train.map((v) => v.speed);
  // Some orders are too urgent for any train. The rest are timed for one train, so slower ones come late.
  const urgent = id !== 1 && Math.random() < (role === "private" ? 0.75 : 0.45);
  const hours = urgent
    ? (km / Math.max(...speeds)) * (0.4 + Math.random() * 0.4)
    : (km / (id === 1 ? Math.min(...speeds) : pick(speeds))) * 1.08;
  const { base, perKm } = PAY[role];
  return {
    id, role, goods, name, from, to,
    within: Math.max(8, Math.ceil(hours)),
    pay: Math.round((base + km * perKm) / 10) * 10,
  };
}

/** Drawings: scripts/stamps. */
export const stampOf = (city: string) => `/art/stamps/${city.toLowerCase().replaceAll(" ", "-")}.svg`;

export const isLate = (order: Order, hours: number) => Math.round(hours) > order.within;
export const earned = (order: Order, hours: number) => (isLate(order, hours) ? order.pay / 2 : order.pay);
