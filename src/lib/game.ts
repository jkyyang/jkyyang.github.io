import { vehicles, type Vehicle } from "../data/vehicles.ts";
import { flight } from "./flight.ts";
import { findRoute, type Network } from "./rail.ts";
import { makeTrack, type Track } from "./track.ts";

type Role = Vehicle["role"];
type Kind = Vehicle["kind"];

/** Someone or something waiting in a city. */
export interface Order {
  id: number;
  name: Cargo;
  from: string;
  to: string;
  /** Hours it has when it lands. */
  within: number;
  /** The hour of the round it must arrive by. Late orders earn half. */
  due: number;
  pay: number;
  /** A slow train, a faster and dearer train, and a plane, in this order. */
  offers: Offer[];
}

export interface Trip {
  track: Track;
  km: number;
  hours: number;
  cost: number;
}

/** A vehicle, and what it needs and charges for one order. */
export interface Offer extends Trip {
  vehicle: Vehicle;
}

/** An order on its way. */
export interface Service extends Offer {
  order: Order;
  /** The hour of the round it left in. */
  began: number;
  /** What it earns, settled when it leaves. */
  pay: number;
  late: boolean;
}

/** What an order pays. The money is made up. Speeds and costs belong to each vehicle: src/data/vehicles.ts. */
const PAY: Record<Role, { base: number; perKm: number }> = {
  passenger: { base: 200, perKm: 0.25 },
  freight: { base: 250, perKm: 0.25 },
  private: { base: 500, perKm: 0.75 },
};
/** A round, in hours. One hour is one second. The leaderboard's service knows it by this number. */
export const ROUND = 120;
/** Money at the start. */
export const BALANCE = 1000;
/** The leaderboard's service takes no higher score for a round of this length, so nobody earns more. */
export const TOP_SCORE = 180_000;
export const MAX_RUNNING = 5;
export const MAX_WAITING = 3;

/** Everything there is to carry, in the order of the pictures in public/art/game/cargo.png. */
export const CARGO = [
  "Salmon", "Wheat", "Lobster", "Oranges", "Coffee", "Spacesuits", "Medicine", "Books", "Bagels", "Trumpets", "Parcels",
  "Students", "Skiers", "Hockey fans", "Tourists", "A family", "A band",
  "A film star", "An executive", "A surgeon", "A chef",
] as const;
export type Cargo = (typeof CARGO)[number];

const people: Record<Exclude<Role, "freight">, readonly Cargo[]> = { passenger: CARGO.slice(11, 17), private: CARGO.slice(17) };

/** What each city ships. The rest send parcels. */
const freight: Record<string, Cargo> = {
  Vancouver: "Salmon", Winnipeg: "Wheat", Halifax: "Lobster", Miami: "Oranges", Seattle: "Coffee", Houston: "Spacesuits",
  Mississauga: "Medicine", Toronto: "Books", Montreal: "Bagels", "New Orleans": "Trumpets",
};

/** Any vehicle can take any order. A vehicle's place here is its row in the sheets for the bays. */
export const fleet: Record<Kind, Vehicle[]> = {
  train: vehicles.filter((v) => v.kind === "train"),
  plane: vehicles.filter((v) => v.kind === "plane"),
};

const routes = new Map<string, { track: Track; km: number }>();

function routeFor(network: Network, kind: Kind, from: string, to: string) {
  const key = `${kind}|${from}|${to}`;
  let route = routes.get(key);
  if (!route) {
    const found = kind === "train" ? findRoute(network, from, to) : flight(network, from, to);
    if (!found) throw new Error(`No railway from ${from} to ${to}`);
    routes.set(key, (route = { track: makeTrack(found.path), km: found.km }));
  }
  return route;
}

export function planTrip(network: Network, vehicle: Vehicle, { from, to }: Pick<Order, "from" | "to">): Offer {
  const route = routeFor(network, vehicle.kind, from, to);
  return { ...route, vehicle, hours: route.km / vehicle.speed, cost: Math.round((route.km * vehicle.perKm) / 10) * 10 };
}

/** Hours as the visitor reads them. */
export const wholeHours = ({ hours }: Pick<Trip, "hours">) => Math.max(1, Math.round(hours));
/** The hours an order still has, as the visitor reads them. They fall in step with the round clock. */
export const hoursLeft = ({ due }: Pick<Order, "due">, clock: number) => Math.max(0, Math.ceil(due - clock));
/** Whether a vehicle that leaves now comes too late. */
export const isLate = (order: Pick<Order, "due">, trip: Pick<Trip, "hours">, clock: number) => wholeHours(trip) > hoursLeft(order, clock);

const pick = <T>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)];
const ROLES: Role[] = ["freight", "passenger", "private"];
/** An order that isn't urgent is timed for a train of one of these speeds, so slower ones come late. */
const PACES = [59, 68, 75, 96, 125];
/** Hours an order has on top of its trip, to choose in. */
const PATIENCE = 10;
const FASTEST = Math.max(...fleet.train.map((v) => v.speed));

/** What must be true of an order's three vehicles: each is dearer than the one before and no slower, and when the order lands one is on time and leaves a profit. */
export const fair = (order: Omit<Order, "offers">, offers: Offer[]) =>
  offers.every((offer, i) => !i || (offer.cost > offers[i - 1].cost && offer.hours < offers[i - 1].hours)) &&
  offers.some((offer) => wholeHours(offer) <= order.within && offer.cost < order.pay);

/** An order's vehicles after the one in `bay` has left with another order. The other two stay, unless no vehicle goes with them. */
export function replace(network: Network, order: Order, bay: number, busy: Set<Vehicle>, clock: number, balance: number) {
  const left = ROUND - clock;
  const free = fleet[bay < 2 ? "train" : "plane"].filter((v) => !busy.has(v) && order.offers.every(({ vehicle }) => vehicle !== v));
  const sets = free.map((v) => order.offers.map((offer, i) => (i === bay ? planTrip(network, v, order) : offer))).filter((offers) => fair(order, offers));
  // Better one that is still on time, or at least arrives before the end.
  const arrives = sets.filter((offers) => offers[bay].hours < left);
  const intime = arrives.filter((offers) => !isLate(order, offers[bay], clock));
  if (sets.length) return pick(intime.length ? intime : arrives.length ? arrives : sets);
  const urgent = fleet.train.every((v) => wholeHours(planTrip(network, v, order)) > order.within);
  return offersFor(network, order, busy, urgent, left, balance);
}

/**
 * Three vehicles for an order: always a slow train, a faster and dearer train, and a plane. They are chosen once, with the order, out of
 * eighty tries, for prices and hours worth comparing. `busy` ones are out, or offered to another order.
 */
function offersFor(network: Network, order: Omit<Order, "offers">, busy: Set<Vehicle>, urgent: boolean, left: number, balance: number) {
  const offers = (kind: Kind) => fleet[kind].filter((v) => !busy.has(v)).map((v) => planTrip(network, v, order));
  const trains = offers("train");
  const all = offers("plane");
  const paying = all.filter(({ cost }) => cost < order.pay);
  const planes = paying.length ? paying : all;
  const late = (offer: Offer) => wholeHours(offer) > order.within;
  let best: Offer[] = [];
  let most = -1;
  for (let i = 0; i < 80 && most < 33; i++) {
    const [slow, fast] = [pick(trains), pick(trains)].sort((a, b) => a.cost - b.cost);
    const plane = pick(planes);
    if (slow === fast) continue;
    const good =
      (fair(order, [slow, fast, plane]) ? 20 : 0) +
      (slow.cost < fast.cost && wholeHours(slow) > wholeHours(fast) ? 4 : 0) +
      (fast.cost < plane.cost ? 3 : 0) +
      (fast.hours < left - 4 ? 3 : 0) +
      (urgent || !late(fast) ? 2 : 0) +
      (plane.cost <= Math.max(400, balance) ? 1 : 0);
    if (good > most) [most, best] = [good, [slow, fast, plane]];
  }
  return best;
}

/** Numbers every order ever made, so that what is kept by an order's id never belongs to one of another round. */
let made = 0;

/** The round's next order, its `nth`. `room` is what an order's sign needs on this screen, in map units: it lands clear of the others. */
export function nextOrder(
  network: Network, nth: number, waiting: Order[], room: { w: number; h: number }, busy: Set<Vehicle>, clock: number, balance: number,
): Order {
  const left = ROUND - clock;
  const place = (city: string) => network.cities[city];
  const clear = (a: string, b: string) => Math.abs(place(a)[1] - place(b)[1]) > room.w || Math.abs(place(a)[2] - place(b)[2]) > room.h;
  const cities = Object.keys(network.cities);
  const empty = cities.filter((city) => waiting.every((o) => o.from !== city));
  const open = empty.filter((city) => waiting.every((o) => clear(city, o.from)));
  const from = pick(open.length ? open : empty);
  const km = (kind: Kind, to: string) => routeFor(network, kind, from, to).km;
  // Goals come closer as time runs out, so that a fast train can still arrive.
  const reach = Math.max(1300, Math.min(4600, (left - 7) * 125));
  const far = cities.filter((city) => city !== from && km("plane", city) > 700);
  const near = far.filter((city) => km("train", city) < reach);
  const to = pick(near.length ? near : far);

  const role = ROLES[(nth - 1) % ROLES.length];
  const name = role === "freight" ? (freight[from] ?? "Parcels") : pick(people[role].filter((one) => waiting.every((o) => o.name !== one)));
  const length = km("train", to);
  // Some orders are urgent: soon, or from the start, only a plane is fast enough.
  const urgent = nth > 2 && Math.random() < (role === "private" ? 0.7 : 0.3);
  const hours = urgent ? (length / FASTEST) * (0.4 + Math.random() * 0.4) : (length / pick(PACES)) * 1.08;
  const { base, perKm } = PAY[role];
  const within = Math.ceil(hours) + PATIENCE;
  // From a whole hour on, so that all the clocks change at the same moment.
  const order = { id: ++made, name, from, to, within, due: Math.floor(clock) + within, pay: Math.round((base + length * perKm) / 10) * 10 };
  return { ...order, offers: offersFor(network, order, busy, urgent, left, balance) };
}
