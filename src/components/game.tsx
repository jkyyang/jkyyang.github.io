"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Foreground, type Departure } from "@/components/foreground";
import { GameMap, VIEW } from "@/components/game-map";
import { hours, money, Ticket, type Way } from "@/components/ticket";
import { Stamp } from "@/components/stamp";
import { aboutMe } from "@/data/aboutme";
import {
  earned, fleet, isLate, MAX_RUNNING, MAX_WAITING, nextOrder, planTrip, serviceTrip,
  type Order, type Service, type Trip,
} from "@/lib/game";
import type { Network } from "@/lib/rail";
import { loadGame, saveGame, type Save } from "@/lib/save";
import { useGame } from "@/lib/use-game";

const START = 1000;
const TICKET = { w: 324, h: 272 };

/** Where the home stamp stands, in map units: in the Atlantic, with a line to the city. */
const HOME = { x: 935, y: 610 };

/** How the map's drawing units land on the screen, inside the map's box. */
interface Frame {
  scale: number;
  left: number;
  top: number;
  width: number;
  height: number;
  /** Everything on the ticket and the buttons grows on a very large screen. */
  zoom: number;
  /** On a tall screen the ticket opens under the map instead of on it. */
  tall: boolean;
}

/** One screen: orders fall on cities, the visitor picks one up and sends it by train or plane. */
export function Game() {
  const root = useRef<HTMLElement>(null);
  const map = useRef<HTMLDivElement>(null);
  const [network, setNetwork] = useState<Network | null>(null);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [covered, setCovered] = useState(false);
  const [frame, setFrame] = useState<Frame | null>(null);

  const [waiting, setWaiting] = useState<Order[]>([]);
  const [chosenId, setChosenId] = useState<number | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [turns, setTurns] = useState({ train: 0, plane: 0 });
  const [departure, setDeparture] = useState<Departure | null>(null);
  const [balance, setBalance] = useState(START);
  const [delivered, setDelivered] = useState(0);
  const [paid, setPaid] = useState<{ id: number; city: string; text: string }[]>([]);
  const [stamps, setStamps] = useState<string[]>([]);
  const [news, setNews] = useState("");
  const count = useRef(0);
  /** The save has been read. Nothing is written before that. */
  const [ready, setReady] = useState(false);
  const running = !paused && !covered;

  const restore = (save: Save) => {
    setBalance(save.balance);
    setDelivered(save.delivered);
    setStamps(save.stamps);
    setWaiting(save.waiting);
    setServices(save.services);
    setTurns(save.turns);
    count.current = save.count;
  };

  useEffect(() => {
    const save = loadGame();
    if (save) restore(save);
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
        zoom: window.innerHeight < 480 ? 0.8 : Math.max(1, Math.min(1.7, window.innerWidth / 1600, window.innerHeight / 850)),
        tall: window.innerWidth / window.innerHeight < 1.25,
        left: (width - VIEW.width * scale) / 2 - VIEW.x * scale,
        top: (height - VIEW.height * scale) / 2 - VIEW.y * scale,
      });
    });
    watch.observe(box);
    return () => watch.disconnect();
  }, []);

  // Orders fall one at a time. When the game is paused they still come, or there would be nothing to pick.
  useEffect(() => {
    if (!network || !ready || covered || waiting.length >= MAX_WAITING) return;
    const wait = waiting.length < 3 ? 1100 : 5000;
    const timer = setTimeout(() => {
      count.current += 1;
      const id = count.current;
      setWaiting((all) => [...all, nextOrder(network, id, all)]);
      if (id === 1) setTimeout(() => setChosenId((now) => now ?? 1), 1300);
    }, count.current === 0 ? 500 : wait);
    return () => clearTimeout(timer);
  }, [network, ready, covered, waiting]);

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
    setStamps((had) => (had.includes(order.to) ? had : [...had, order.to]));
    setNews(`${order.name} arrived in ${order.to}${isLate(order, trip.hours) ? " late" : ""}: ${money(pay)}.`);
    setPaid((all) => [...all.slice(-3), { id, city: order.to, text: `+${money(pay)}` }]);
  };
  const hoursOf = useGame(root, services, trips, running, size, arrive);

  // Saved on every change, and once more on leaving, for how far the vehicles have got.
  useEffect(() => {
    if (!ready) return;
    const save = () =>
      saveGame({
        balance, delivered, stamps, waiting, turns, count: count.current,
        services: services.map((service) => ({ ...service, hours: hoursOf(service.id) ?? service.hours })),
      });
    save();
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", save);
    return () => {
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", save);
    };
  }, [ready, balance, delivered, stamps, waiting, turns, services, hoursOf]);

  const restart = () => {
    // Order numbers go on counting, so a new order is never mistaken for an old one.
    restore({ balance: START, delivered: 0, stamps: [], waiting: [], services: [], turns, count: count.current });
    setChosenId(null);
    setPaid([]);
    setNews("New game.");
  };

  const chosen = waiting.find((order) => order.id === chosenId) ?? null;
  const ways: Way[] = chosen
    ? (["train", "plane"] as const).map((kind) => {
        const choices = fleet[chosen.role][kind];
        const at = ((turns[kind] % choices.length) + choices.length) % choices.length;
        return { kind, vehicle: choices[at], trip: network && planTrip(network, choices[at], chosen) };
      })
    : [];

  const send = ({ kind, vehicle, trip }: Way) => {
    if (!chosen || !trip || trip.cost > balance || services.length >= MAX_RUNNING) return;
    setServices((all) => [...all, { id: chosen.id, vehicle: vehicle.id, order: chosen }]);
    setWaiting((all) => all.filter((order) => order.id !== chosen.id));
    setBalance((had) => had - trip.cost);
    setDeparture({ id: chosen.id, vehicle });
    setNews(`${chosen.name} left ${chosen.from} by ${kind}.`);
    setChosenId(null);
    setPaused(false);
  };

  const at = (city: string) => {
    const [, x, y] = network!.cities[city];
    return { x: x * frame!.scale + frame!.left, y: y * frame!.scale + frame!.top };
  };
  const orderSize = frame ? Math.max(44, Math.min(92, 66 * frame.scale)) : 60;

  const spot = chosen && frame && network ? placeTicket(chosen, ways[0].trip, frame, at, orderSize) : null;
  const hidden =
    spot && frame && !frame.tall
      ? {
          x: (spot.left - frame.left) / frame.scale,
          y: (spot.top - frame.top) / frame.scale,
          w: (TICKET.w * frame.zoom) / frame.scale,
          h: (TICKET.h * frame.zoom) / frame.scale,
        }
      : null;

  // The stamps collected so far: in the Pacific on a wide screen, under the map on a tall one.
  const passport = stamps.length > 0 && (
    <ul className="passport" aria-label="Stamps collected">
      {stamps.map((city) => (
        <li key={city}>
          <Stamp city={city} alt={city} />
        </li>
      ))}
    </ul>
  );

  return (
    <section
      ref={root}
      style={{ "--zoom": frame?.zoom ?? 1 } as React.CSSProperties}
      className="game relative h-full overflow-hidden bg-sky text-white"
      aria-label="Transport game"
      onKeyDown={(event) => event.key === "Escape" && setChosenId(null)}
    >
      <div className="game-side">
        <p className="text-[clamp(2rem,min(3.5vw,9svh),5.5rem)] font-semibold leading-none">{aboutMe.name}</p>
        <p className="game-score">
          <span className="text-[clamp(1.5rem,min(2.4vw,5svh),2.75rem)] font-semibold tabular-nums leading-none">{money(balance)}</span>
          <span className="whitespace-nowrap text-[clamp(1rem,1.2vw,1.375rem)] tabular-nums">{delivered} delivered</span>
        </p>
        <div className="game-buttons">
          <a href="#about" className="flex h-11 items-center bg-ink px-4 hover:bg-white hover:text-ink">
            Résumé
          </a>
          <button type="button" className="h-11 w-[5.25rem] bg-ink hover:bg-white hover:text-ink" onClick={() => setPaused(!paused)}>
            {paused ? "Play" : "Pause"}
          </button>
          <button type="button" className="h-11 bg-ink px-4 hover:bg-white hover:text-ink" onClick={restart}>
            Restart
          </button>
        </div>
        {!frame?.tall && passport}
      </div>

      <div ref={map} className="game-map">
        <GameMap
          network={network}
          services={services}
          trips={trips}
          chosen={chosen}
          ways={ways}
          waiting={waiting}
          size={size}
          hidden={hidden}
          home={{ city: aboutMe.home, ...HOME }}
        />
        {frame?.tall && passport}
        {network && frame && (
          <p className="home" style={{ left: Math.min(HOME.x * frame.scale + frame.left, frame.width - (frame.tall && frame.width < 700 ? 42 : 62)), top: HOME.y * frame.scale + frame.top }}>
            <Stamp city={aboutMe.home} />
            I live in {aboutMe.home}
          </p>
        )}
        {network &&
          frame &&
          waiting.map((order) => {
            const { x, y } = at(order.from);
            return (
              <button
                key={order.id}
                type="button"
                className="order"
                style={{ left: Math.max(orderSize / 2, Math.min(x, frame.width - orderSize / 2)), top: Math.max(y, orderSize), width: orderSize, height: orderSize, zIndex: Math.round(y) }}
                aria-pressed={order.id === chosenId}
                aria-label={`${order.name}, ${order.from} to ${order.to}, ${money(order.pay)} within ${hours(order.within)}`}
                onClick={() => setChosenId(order.id === chosenId ? null : order.id)}
              >
                <span className="order-shadow" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/art/orders/${order.goods}.svg`} alt="" draggable={false} />
              </button>
            );
          })}
        {network &&
          frame &&
          paid.map(({ id, city, text }) => (
            <div key={id} aria-hidden="true" className="arrival" style={{ left: at(city).x, top: at(city).y }}>
              <Stamp city={city} />
              <span className="paid">{text}</span>
            </div>
          ))}
        {chosen && spot && (
          <div key={chosen.id} className="ticket-place" style={spot.style}>
            <Ticket
              order={chosen}
              ways={ways}
              balance={balance}
              full={services.length >= MAX_RUNNING}
              onSend={send}
              onTurn={(kind, by) => setTurns((now) => ({ ...now, [kind]: now[kind] + by }))}
            />
          </div>
        )}
      </div>

      <Foreground departure={departure} running={running} />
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

/** On a wide screen the ticket opens beside its order, where it hides the least of the route. */
function placeTicket(
  order: Order,
  rail: Trip | null,
  frame: Frame,
  at: (city: string) => { x: number; y: number },
  orderSize: number,
) {
  const [from, to] = [at(order.from), at(order.to)];
  const [w, h] = [TICKET.w * frame.zoom, TICKET.h * frame.zoom];
  const gap = orderSize / 2 + 14;
  const middle = from.y - orderSize / 2 - h / 2;
  const spots = [
    [from.x + gap, middle],
    [from.x - gap - w, middle],
    [from.x - w / 2, from.y + 22],
    [from.x - w / 2, from.y - orderSize - 18 - h],
    [from.x + gap, from.y + 10],
    [from.x - gap - w, from.y + 10],
    [from.x + gap, from.y - orderSize - h],
    [from.x - gap - w, from.y - orderSize - h],
  ];
  const points = rail
    ? rail.track.xs.map((x, i) => [x * frame.scale + frame.left, rail.track.ys[i] * frame.scale + frame.top])
    : [];
  let best = { left: 0, top: 0 };
  let least = Infinity;
  for (const [x, y] of spots) {
    const left = Math.max(8, Math.min(frame.width - w - 26 * frame.zoom, x));
    const top = Math.max(30 * frame.zoom, Math.min(frame.height - h - 4, y));
    const holds = (px: number, py: number, edge: number) =>
      px > left - edge && px < left + w + edge && py > top - edge && py < top + h + edge;
    let cost = Math.hypot(left - x, top - y) * 0.6;
    if (holds(from.x, from.y - orderSize / 2, orderSize / 2)) cost += 2000;
    if (holds(to.x, to.y, 24)) cost += 1200;
    for (const [px, py] of points) if (holds(px, py, 4)) cost += 3;
    if (cost < least) [least, best] = [cost, { left, top }];
  }
  const style = {
    "--left": `${best.left}px`,
    "--top": `${best.top}px`,
    "--from-x": `${(from.x - best.left) / frame.zoom}px`,
    "--from-y": `${(from.y - best.top) / frame.zoom}px`,
  } as React.CSSProperties;
  return { ...best, style };
}
