"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Dock, Side } from "@/components/dock";
import { GameMap, VIEW } from "@/components/game-map";
import { aboutMe } from "@/data/aboutme";
import type { Vehicle } from "@/data/vehicles";
import {
  earned, isLate, MAX_RUNNING, MAX_WAITING, nextOrder, planTrip, serviceTrip,
  type Order, type Service, type Trip,
} from "@/lib/game";
import type { Network } from "@/lib/rail";
import { loadGame, saveGame } from "@/lib/save";
import { useGame } from "@/lib/use-game";

const START = 1000;
/** An order's tag on the screen, in pixels. `w` is the widest it gets. */
const TAG = { w: 204, h: 46, up: 9 };
const tagWidth = (order: Order) => Math.max(140, Math.min(TAG.w, 26 + 7 * `${order.name} to ${order.to}`.length));
/** How near an order a vehicle must be let go, in pixels. */
const REACH = 90;

const money = (amount: number) => `$${amount.toLocaleString("en-CA")}`;
const hours = (count: number) => `${Math.round(count)} ${Math.round(count) === 1 ? "hour" : "hours"}`;

/** How the map's drawing units land on the screen, inside the map's box. */
interface Frame {
  scale: number;
  left: number;
  top: number;
  width: number;
  height: number;
}

/** One screen: orders fall on cities, and the visitor drags a train or a plane onto one to send it. */
export function Game() {
  const root = useRef<HTMLElement>(null);
  const map = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const [network, setNetwork] = useState<Network | null>(null);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [covered, setCovered] = useState(false);
  const [frame, setFrame] = useState<Frame | null>(null);

  const [waiting, setWaiting] = useState<Order[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [balance, setBalance] = useState(START);
  const [delivered, setDelivered] = useState(0);
  const [paid, setPaid] = useState<{ id: number; city: string; text: string }[]>([]);
  const [news, setNews] = useState("");
  const count = useRef(0);
  /** The save has been read. Nothing is written before that. */
  const [ready, setReady] = useState(false);
  const running = !paused && !covered;

  const [held, setHeld] = useState<Vehicle | null>(null);
  const [dragging, setDragging] = useState(false);
  const [chosenId, setChosenId] = useState<number | null>(null);
  const justDragged = useRef(false);

  useEffect(() => {
    const save = loadGame();
    if (save) {
      setBalance(save.balance);
      setDelivered(save.delivered);
      setWaiting(save.waiting);
      setServices(save.services);
      count.current = save.count;
    }
    setReady(true);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true);
    fetch("/rail/network.json")
      .then((response) => {
        if (!response.ok) throw new Error(`network.json: ${response.status}`);
        return response.json();
      })
      .then(setNetwork)
      .catch(() => setFailed(true));
    // Nothing needs to move while the résumé covers the game.
    const check = () => setCovered(window.scrollY > window.innerHeight * 0.95);
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, []);

  useEffect(() => {
    const box = map.current!;
    const watch = new ResizeObserver(() => {
      const { offsetWidth: width, offsetHeight: height } = box;
      const scale = Math.min(width / VIEW.width, height / VIEW.height);
      setFrame({
        scale, width, height,
        left: (width - VIEW.width * scale) / 2 - VIEW.x * scale,
        top: (height - VIEW.height * scale) / 2 - VIEW.y * scale,
      });
    });
    watch.observe(box);
    return () => watch.disconnect();
  }, []);

  // Orders fall one at a time. When the game is paused they still come, or there would be nothing to pick.
  const scale = frame?.scale;
  useEffect(() => {
    if (!network || !ready || !scale || covered || waiting.length >= MAX_WAITING) return;
    const timer = setTimeout(() => {
      count.current += 1;
      const id = count.current;
      const room = { w: (TAG.w + 12) / scale, h: (TAG.h + 24) / scale };
      setWaiting((all) => [...all, nextOrder(network, id, all, room)]);
    }, count.current === 0 ? 500 : waiting.length < 2 ? 1100 : 5000);
    return () => clearTimeout(timer);
  }, [network, ready, scale, covered, waiting]);

  const trips = useMemo(() => {
    const planned = new Map<number, Trip>();
    if (!network) return planned;
    for (const service of services) {
      const trip = serviceTrip(network, service);
      if (trip) planned.set(service.id, trip);
    }
    return planned;
  }, [network, services]);

  // Pieces are drawn larger on a small map, or they would be specks.
  const size = frame ? Math.max(0.7, Math.min(1.9, 0.86 / frame.scale)) : 1;

  const arrive = ({ id, order }: Service, trip: Trip) => {
    const pay = earned(order, trip.hours);
    setServices((all) => all.filter((s) => s.id !== id));
    setBalance((had) => had + pay);
    setDelivered((had) => had + 1);
    setNews(`${order.name} arrived in ${order.to}${isLate(order, trip.hours) ? " late" : ""}: ${money(pay)}.`);
    setPaid((all) => [...all.slice(-3), { id, city: order.to, text: `+${money(pay)}` }]);
  };
  const hoursOf = useGame(root, services, trips, running, size, arrive);

  // Saved on every change, and once more on leaving, for how far the vehicles have got.
  useEffect(() => {
    if (!ready) return;
    const save = () =>
      saveGame({
        balance, delivered, waiting, count: count.current,
        services: services.map((service) => ({ ...service, hours: hoursOf(service.id) ?? service.hours })),
      });
    save();
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", save);
    return () => {
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", save);
    };
  }, [ready, balance, delivered, waiting, services, hoursOf]);

  const tripFor = (vehicle: Vehicle, order: Order) => (network ? planTrip(network, vehicle, order) : null);

  /** What stops this vehicle from taking this order, or null. */
  const obstacle = (trip: Trip | null) =>
    !trip ? "No route" : services.length >= MAX_RUNNING ? "All out" : trip.cost > balance ? `Need ${money(trip.cost)}` : null;

  const send = (vehicle: Vehicle, order: Order) => {
    const trip = tripFor(vehicle, order);
    setHeld(null);
    setChosenId(null);
    if (!trip || obstacle(trip)) return;
    setServices((all) => [...all, { id: order.id, vehicle: vehicle.id, order }]);
    setWaiting((all) => all.filter((o) => o.id !== order.id));
    setBalance((had) => had - trip.cost);
    setNews(`${order.name} left ${order.from} with ${vehicle.name}.`);
    setPaused(false);
  };

  const at = (city: string) => {
    const [, x, y] = network!.cities[city];
    return { x: x * frame!.scale + frame!.left, y: y * frame!.scale + frame!.top };
  };
  /** The top left corner of an order's tag, above its city and inside the map. */
  const tagAt = (order: Order) => {
    const { x, y } = at(order.from);
    const width = tagWidth(order);
    return {
      left: Math.max(6, Math.min(frame!.width - width - 6, x - width / 2)),
      top: Math.max(4, y - TAG.h - TAG.up),
      width,
    };
  };

  const press = (event: ReactPointerEvent, vehicle: Vehicle) => {
    if (event.button !== 0 || !network) return;
    const [x0, y0] = [event.clientX, event.clientY];
    const touch = event.pointerType === "touch";
    let moving = false;
    let over: Order | null = null;
    justDragged.current = false;

    const move = (now: PointerEvent) => {
      const [dx, dy] = [now.clientX - x0, now.clientY - y0];
      if (!moving) {
        // A finger moving sideways scrolls the row.
        if (Math.hypot(dx, dy) < 6 || (touch && Math.abs(dx) > Math.abs(dy))) return;
        moving = true;
        justDragged.current = true;
        setHeld(vehicle);
        setDragging(true);
        setChosenId(null);
      }
      if (ghost.current) ghost.current.style.transform = `translate(${now.clientX}px, ${now.clientY - (touch ? 34 : 0)}px)`;
      const box = map.current!.getBoundingClientRect();
      const [x, y] = [now.clientX - box.left, now.clientY - box.top];
      let least = REACH;
      over = null;
      for (const order of waiting) {
        const { left, top, width } = tagAt(order);
        const far = Math.hypot(x - Math.max(left, Math.min(left + width, x)), y - Math.max(top, Math.min(top + TAG.h, y)));
        if (far < least) [least, over] = [far, order];
      }
      setChosenId((over as Order | null)?.id ?? null);
    };
    const stop = (done: boolean) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", cancel);
      if (!moving) return;
      // A click can follow the drop. It isn't a choice.
      setTimeout(() => (justDragged.current = false));
      setDragging(false);
      if (done && over) send(vehicle, over);
      else {
        setHeld(null);
        setChosenId(null);
      }
    };
    const drop = () => stop(true);
    const cancel = () => stop(false);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", cancel);
  };

  const chosen = waiting.find((order) => order.id === chosenId) ?? null;
  const way = held && chosen ? tripFor(held, chosen) : null;

  // Without dragging: pick a vehicle and then an order, or the other way round.
  const pick = (vehicle: Vehicle) => {
    if (justDragged.current) return;
    if (chosen) send(vehicle, chosen);
    else setHeld(held?.id === vehicle.id ? null : vehicle);
  };
  const choose = (order: Order) => {
    if (held) send(held, order);
    else setChosenId(order.id === chosenId ? null : order.id);
  };

  const estimate = (order: Order, trip: Trip | null) =>
    obstacle(trip) ?? `${hours(trip!.hours)}${isLate(order, trip!.hours) ? ", late" : ""}, ${money(trip!.cost)}`;

  return (
    <section
      ref={root}
      className="game relative h-full overflow-hidden bg-sky text-white"
      aria-label="Transport game"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        setHeld(null);
        setChosenId(null);
      }}
    >
      <div className="game-side">
        <p className="text-[clamp(1.5rem,min(2vw,5svh),2.75rem)] font-semibold leading-none">{aboutMe.name}</p>
        <p className="flex items-baseline gap-3">
          <span className="text-[clamp(1.125rem,min(1.4vw,3.6svh),1.75rem)] font-medium tabular-nums leading-none">{money(balance)}</span>
          <span className="whitespace-nowrap text-[15px] tabular-nums opacity-85">{delivered} delivered</span>
        </p>
        <p className="flex gap-5 text-[15px] font-medium">
          <a href="#about" className="py-2 hover:text-ink">
            Résumé
          </a>
          <button type="button" className="py-2 hover:text-ink" onClick={() => setPaused(!paused)}>
            {paused ? "Play" : "Pause"}
          </button>
        </p>
      </div>

      <div ref={map} className="game-map">
        {frame && <Ground {...frame} />}
        <GameMap
          network={network}
          services={services}
          trips={trips}
          chosen={chosen}
          held={held}
          way={way}
          tags={
            network && frame
              ? waiting.map((order) => {
                  const { left, top, width } = tagAt(order);
                  return {
                    x: (left - frame.left) / frame.scale,
                    y: (top - frame.top) / frame.scale,
                    w: width / frame.scale,
                    h: TAG.h / frame.scale,
                  };
                })
              : []
          }
          size={size}
        />
        {network &&
          frame &&
          waiting.map((order) => (
            <button
              key={order.id}
              type="button"
              className="order"
              style={{ ...tagAt(order), height: TAG.h }}
              aria-pressed={order.id === chosenId}
              aria-label={`${order.name}, ${order.from} to ${order.to}, ${money(order.pay)} within ${hours(order.within)}`}
              onClick={() => choose(order)}
              onPointerEnter={() => held && !dragging && setChosenId(order.id)}
              onFocus={() => held && setChosenId(order.id)}
            >
              <span>
                <b>
                  {order.name} to {order.to}
                </b>
                {held && order.id === chosenId ? estimate(order, way) : `${money(order.pay)} in ${hours(order.within)}`}
              </span>
            </button>
          ))}
        {network &&
          frame &&
          paid.map(({ id, city, text }) => (
            <span key={id} className="paid" aria-hidden="true" style={{ left: at(city).x, top: at(city).y - 28 }}>
              {text}
            </span>
          ))}
      </div>

      <Dock
        held={held}
        nudge={delivered === 0 && services.length === 0 && waiting.length > 0 && !held}
        note={(vehicle) => (chosen && !dragging ? estimate(chosen, tripFor(vehicle, chosen)) : `${vehicle.speed} km/h`)}
        onPress={press}
        onPick={pick}
      />
      <div ref={ghost} className="ghost" hidden={!dragging} aria-hidden="true">
        {held && <Side vehicle={held} />}
      </div>

      {failed && (
        <p className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 bg-ink px-4 py-3 font-medium">
          The map&apos;s routes didn&apos;t load. Refresh to try again.
        </p>
      )}
      <p className="sr-only" aria-live="polite">
        {news}
      </p>
    </section>
  );
}

/** Land and tracks. They never change, so they are pictures under the live map and are painted once. */
function Ground({ scale, left, top }: Frame) {
  const box = (x: number, y: number, w: number, h: number) => ({
    left: left + x * scale,
    top: top + y * scale,
    width: w * scale,
    height: h * scale,
  });
  return (
    <div className="ground" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/rail/land.webp" alt="" style={box(-191, -300, 2091, 1700)} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/rail/network.webp" alt="" style={{ ...box(0, 0, 1000, 915), opacity: 0.2 }} />
    </div>
  );
}
