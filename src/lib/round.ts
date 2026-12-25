import type { Vehicle } from "../data/vehicles.ts";
import {
  BALANCE, hoursLeft, isLate, MAX_RUNNING, MAX_WAITING, nextOrder, planTrip, replace, ROUND, TOP_SCORE,
  type Cargo, type Offer, type Order, type Service,
} from "./game.ts";
import type { Network } from "./rail.ts";

type Phase = "start" | "count" | "play" | "pause" | "end";
type Pointer = "mouse" | "focus";
export type Obstacle = "full" | "slow" | "dear" | null;

/** One of the three places in the station. `gone` is how its vehicle left, until the next one rolls in. */
export interface Bay {
  offer: Offer | null;
  gone: "" | "rolled" | "flown";
}

/** The clock before the first order: it lands half a second after it appears. */
const LANDING = -0.5;
/** Hours between orders: the first three, and later. None come in the last hours. */
const [FIRST, LATER, LAST] = [1.2, 5, 9];
/** Milliseconds a second press on the same place does nothing, and until the next vehicles roll in. */
const [LOCK, REFILL] = [500, 320];
/** The hours said aloud to a visitor who can't see the clock. */
const CALLS = [60, 30, 15];

export const money = (amount: number) => `$${amount.toLocaleString("en-CA")}`;

/** One round of the game: everything that is true at this moment, and the rules that change it. src/components/game.tsx draws it again after every change. */
export class Round {
  phase: Phase = "start";
  /** Hours into the round. */
  clock = LANDING;
  balance = BALANCE;
  waiting: Order[] = [];
  out: Service[] = [];
  /** What has arrived, first to last. */
  goods: Cargo[] = [];
  best: { vehicle: Vehicle; profit: number } | null = null;
  /** One order is always chosen, so there are always prices to compare. */
  chosen: Order | null = null;
  bays: Bay[] = [];
  /** The order the station shows. It changes a moment after `chosen`. */
  noted: Order | null = null;
  /** The bay under the mouse and the one with the focus, the last to come at the end. Whatever comes into a bay, it stays pointed at. */
  private pointed: { by: Pointer; bay: number }[] = [];
  /** A vehicle being dragged, and the order it is over. */
  held: Offer | null = null;
  over: Order | null = null;
  /** Money that has just come in. */
  paid: { id: number; city: string; pay: number; at: number }[] = [];
  news = "";
  /** Goes up when something the visitor can't afford is pressed. */
  refused = 0;
  /** Goes up with every new round. */
  number = 0;
  network: Network | null = null;
  /** What a sign needs, in map units. src/lib/layout.ts knows. */
  room = { w: 200, h: 100 };

  version = 0;
  private listeners = new Set<() => void>();
  private orders = 0;
  private nextAt = LANDING;
  private lockedTill = 0;
  private filling: ReturnType<typeof setTimeout> | undefined;
  /** The bay of the vehicle being dragged. */
  private from = 0;
  /** What a pause interrupted. */
  private paused: "count" | "play" = "play";
  private closed = "";

  constructor() {
    this.clear();
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };
  private changed() {
    this.version++;
    for (const listener of this.listeners) listener();
  }

  /** The rail network has loaded. Until then no hour passes. */
  connect(network: Network) {
    this.network = network;
    this.changed();
  }

  get left() {
    return ROUND - this.clock;
  }

  private clear() {
    clearTimeout(this.filling);
    this.clock = this.nextAt = LANDING;
    this.balance = BALANCE;
    [this.waiting, this.out, this.goods, this.paid] = [[], [], [], []];
    this.best = this.chosen = this.noted = this.held = this.over = null;
    this.pointed = [];
    this.bays = [0, 1, 2].map(() => ({ offer: null, gone: "" }));
    this.orders = 0;
    this.news = this.closed = "";
    this.refused = 0;
  }

  begin() {
    this.clear();
    this.number++;
    this.phase = "count";
    this.changed();
  }
  /** The clock runs once the counting is over. */
  play() {
    if (this.phase !== "count") return;
    this.phase = "play";
    this.changed();
  }
  pause() {
    if (this.phase !== "count" && this.phase !== "play") return;
    this.paused = this.phase;
    this.phase = "pause";
    this.pointed = [];
    this.drop(false);
    this.changed();
  }
  /** After a pause that interrupted the counting, it counts again. */
  resume() {
    if (this.phase !== "pause") return;
    this.phase = this.paused;
    this.changed();
  }

  /** What stops a vehicle from taking an order now. */
  obstacle({ hours, cost }: Offer): Obstacle {
    return this.out.length >= MAX_RUNNING ? "full" : hours > this.left ? "slow" : cost > this.balance ? "dear" : null;
  }

  /** The vehicle whose way is on the map: the one pointed at, or else the cheapest that is on time. */
  get shown() {
    if (this.held) return this.held;
    const offer = this.pointed.length ? this.bays[this.pointed.at(-1)!.bay].offer : null;
    if (offer && this.chosen?.offers.includes(offer)) return offer;
    const open = this.chosen?.offers.filter((offer) => !this.obstacle(offer)) ?? [];
    return open.find((offer) => !isLate(this.chosen!, offer, this.clock)) ?? open[0] ?? null; // From cheap to dear: `offersFor`.
  }
  /** The hours an order still has, and whether none of its vehicles can make them any more. */
  timeOf(order: Order) {
    return { hours: hoursLeft(order, this.clock), lost: order.offers.every((offer) => isLate(order, offer, this.clock)) };
  }
  /** The order the map shows. */
  get target() {
    return this.held ? this.over : this.chosen;
  }

  /** The mouse or the focus comes to a bay, or leaves it. */
  point(by: Pointer, bay: number | null) {
    this.pointed = this.pointed.filter((one) => one.by !== by);
    if (bay !== null) this.pointed.push({ by, bay });
    this.changed();
  }

  /** Picks up the vehicle in a bay, if it is still this one. Nothing changes in the bays until `drop`. */
  pick(bay: number, offer: Offer) {
    const place = this.bays[bay];
    if (this.phase !== "play" || this.held || place.offer !== offer || place.gone) return;
    clearTimeout(this.filling);
    this.held = offer;
    this.from = bay;
    this.changed();
  }
  carry(over: Order | null) {
    if (!this.held || this.over === over) return;
    this.over = over;
    this.changed();
  }
  /** Lets go of the vehicle. Over an order, this very one leaves with it, whatever has happened to its bay. */
  drop(send: boolean) {
    const { held, over } = this;
    if (!held) return;
    this.held = this.over = null;
    if (send && over && this.network && this.waiting.includes(over) && this.leave(planTrip(this.network, held.vehicle, over), over, this.from)) return;
    this.chosen ??= this.waiting[0] ?? null;
    this.fill();
    this.changed();
  }

  choose(order: Order | null) {
    if (this.held || (this.chosen === order && order)) return;
    this.chosen = order;
    this.fill();
    this.changed();
  }
  /** Chooses the order after this one, or the one before. */
  step(by: 1 | -1) {
    const { waiting, chosen } = this;
    if (this.phase === "play" && waiting.length) this.choose(waiting[(waiting.indexOf(chosen!) + by + waiting.length) % waiting.length]);
  }

  /** Brings the chosen order's vehicles into the bays, now or after so many milliseconds. */
  private fill(wait = 0) {
    clearTimeout(this.filling);
    const now = () => {
      this.noted = this.chosen;
      this.bays = [0, 1, 2].map((i) => ({ offer: this.chosen?.offers[i] ?? null, gone: "" }));
    };
    if (!wait) return now();
    this.filling = setTimeout(() => {
      now();
      this.changed();
    }, wait);
  }

  /** Vehicles that are out, or offered to an order other than `own`. */
  private busy(own?: Order) {
    return new Set([...this.out, ...this.waiting.flatMap((order) => (order === own ? [] : order.offers))].map(({ vehicle }) => vehicle));
  }

  /** Sends the vehicle in a bay with the chosen order. True when it left. */
  send(bay: number) {
    const { chosen } = this;
    const { offer } = this.bays[bay];
    // Until the bays have changed, what stands there belongs to an order that has left.
    if (this.phase !== "play" || performance.now() < this.lockedTill || this.held || !chosen || !offer || chosen.offers[bay] !== offer) return false;
    return this.leave(offer, chosen, bay);
  }

  private leave(offer: Offer, order: Order, bay: number) {
    const { vehicle, cost } = offer;
    const obstacle = this.obstacle(offer);
    if (obstacle) {
      if (obstacle === "dear") {
        this.refused++;
        this.changed();
      }
      return false;
    }
    this.balance -= cost;
    const late = isLate(order, offer, this.clock);
    this.out = [...this.out, { ...offer, order, began: this.clock, late, pay: late ? order.pay / 2 : order.pay }];
    this.waiting = this.waiting.filter((o) => o !== order);
    if (!this.waiting.length) this.nextAt = Math.min(this.nextAt, this.clock + FIRST);
    this.news = `${vehicle.name} left ${order.from} for ${order.to}.`;
    this.lockedTill = performance.now() + LOCK;
    this.bays = this.bays.map((b, i) => (i === bay ? { ...b, gone: vehicle.kind === "plane" ? "flown" : "rolled" } : b));
    // It was offered to another order. One of its kind takes its place there.
    for (const other of this.waiting) {
      const i = other.offers.findIndex((o) => o.vehicle === vehicle);
      if (i >= 0) other.offers = replace(this.network!, other, i, this.busy(other), this.clock, this.balance);
    }
    if (!this.chosen || this.chosen === order) this.chosen = this.waiting[0] ?? null; // The one that has waited longest.
    this.fill(REFILL);
    this.changed();
    return true;
  }

  /** Runs the round on. What arrives in the last moment still counts. */
  advance(hours: number) {
    if (this.phase !== "play" || !this.network) return;
    const [before, hour] = [this.left, Math.floor(this.clock)];
    this.clock = Math.min(ROUND, this.clock + hours);
    const { left } = this;
    // The orders' hours fall together, once an hour.
    let news = this.waiting.length > 0 && Math.floor(this.clock) !== hour;
    for (const service of this.out) {
      if (this.clock - service.began < service.hours) continue;
      this.arrive(service);
      news = true;
    }
    if (this.expire()) news = true;
    if (this.waiting.length < MAX_WAITING && this.clock >= this.nextAt && left > LAST) {
      const order = nextOrder(this.network, ++this.orders, this.waiting, this.room, this.busy(), this.clock, this.balance);
      this.waiting = [...this.waiting, order];
      this.nextAt = this.clock + (this.orders < 3 ? FIRST : LATER);
      // A new order never changes the choice.
      if (!this.chosen) this.choose(order);
      news = true;
    }
    const call = CALLS.find((hour) => before > hour && left <= hour);
    if (call) {
      this.news = `${call} hours left.`;
      news = true;
    }
    if (left === 0) {
      clearTimeout(this.filling);
      this.phase = "end";
      this.held = this.over = null;
      news = true;
    }
    // An offer can become too slow while it stands there.
    const closed = this.bays.map(({ offer }) => offer && this.obstacle(offer)).join();
    if (closed !== this.closed) {
      this.closed = closed;
      news = true;
    }
    if (news) this.changed();
  }

  /** Orders whose hours are over are gone, and another one comes soon. True if there were any. */
  private expire() {
    const over = this.waiting.filter((order) => !hoursLeft(order, this.clock));
    if (!over.length) return false;
    this.waiting = this.waiting.filter((order) => !over.includes(order));
    this.nextAt = Math.min(this.nextAt, this.clock + FIRST);
    this.news = over.map(({ name, from }) => `${name} in ${from}: too late, the order is gone.`).join(" ");
    if (this.over && over.includes(this.over)) this.over = null;
    if (this.chosen && over.includes(this.chosen)) {
      this.chosen = this.waiting[0] ?? null;
      // Other vehicles come into the bays by themselves, so a press meant for the old ones does nothing. One in the hand stays there.
      this.lockedTill = performance.now() + LOCK;
      if (!this.held) this.fill();
    }
    return true;
  }

  private arrive(service: Service) {
    const { order, vehicle, cost, pay, late } = service;
    this.balance = Math.min(TOP_SCORE, this.balance + pay);
    this.goods.push(order.name);
    this.out = this.out.filter((s) => s !== service);
    if (!this.best || pay - cost > this.best.profit) this.best = { vehicle, profit: pay - cost };
    this.news = `${order.name} arrived in ${order.to}${late ? " late" : ""}: ${money(pay)}.`;
    this.paid = [...this.paid.filter(({ at }) => this.clock - at < 2), { id: order.id, city: order.to, pay, at: this.clock }];
  }
}
