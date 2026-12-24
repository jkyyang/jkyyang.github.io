"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent } from "react";
import { GameMap, VIEW } from "@/components/game-map";
import { Finish } from "@/components/finish";
import { Leave } from "@/components/leave";
import { compare, hours, money, Panel, Side } from "@/components/panel";
import { Start } from "@/components/start";
import type { Vehicle } from "@/data/vehicles";
import {
  BALANCE, earned, isLate, LANDING, MAX_RUNNING, MAX_WAITING, nextOrder, planTrip, ROUND, serviceTrip,
  type Order, type Service, type Trip,
} from "@/lib/game";
import { loadNetwork, loadTerrain } from "@/lib/load";
import { isNight, onNight } from "@/lib/night";
import { CELL, type Frame } from "@/lib/pixels";
import type { Network } from "@/lib/rail";
import { keepName, type Row } from "@/lib/scores";
import { paintTerrain } from "@/lib/terrain";
import { playing } from "@/lib/traffic";
import { useGame } from "@/lib/use-game";
import { nameVisit } from "@/lib/visit";

/** An order's tag on the screen, in pixels. `w` is the widest it gets. */
const TAG = { w: 248, h: 56, up: 16 };
const tagWidth = (order: Order) => Math.max(140, Math.min(TAG.w, 28 + 8.2 * `${order.name} to ${order.to}`.length));
/** How near an order a vehicle must be let go, in pixels. */
const REACH = 90;

/** The hours said aloud to a visitor who can't see the clock. */
const CALLS = [60, 30, 10];

/** One screen: orders fall on cities, and the visitor compares what each train and plane charges, and sends one. A round lasts two minutes. */
export function Game() {
  const root = useRef<HTMLElement>(null);
  const map = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const [network, setNetwork] = useState<Network | null>(null);
  const [failed, setFailed] = useState(false);
  const [part, setPart] = useState<"start" | "play" | "end">("start");
  const [paused, setPaused] = useState(false);
  const [round, setRound] = useState(0);
  /** The visitor's row on the leaderboard, and the round it was added after. */
  const [added, setAdded] = useState<{ round: number; row: Row } | null>(null);
  /** The game lies over the résumé. Its dialogs exist only then. */
  const [open, setOpen] = useState(false);
  /** The nickname. Empty for a guest. */
  const [player, setPlayer] = useState("");
  const [frame, setFrame] = useState<Frame | null>(null);

  const [waiting, setWaiting] = useState<Order[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [balance, setBalance] = useState(BALANCE);
  const [delivered, setDelivered] = useState(0);
  const [paid, setPaid] = useState<{ id: number; city: string; text: string }[]>([]);
  const [news, setNews] = useState("");
  /** Orders so far. */
  const [count, setCount] = useState(0);
  const running = open && part === "play" && !paused;
  /** Hours into the round. `hour` is what the panel's clock shows of it. */
  const clock = useRef(LANDING);
  const [hour, setHour] = useState(ROUND);

  const [held, setHeld] = useState<Vehicle | null>(null);
  const [dragging, setDragging] = useState(false);
  const [chosenId, setChosenId] = useState<number | null>(null);
  /** The order under a vehicle being dragged. */
  const [overId, setOverId] = useState<number | null>(null);
  const justDragged = useRef(false);

  useEffect(() => {
    try {
      localStorage.removeItem("transport-game-2"); // A game kept from before rounds had an end.
    } catch {
      // Storage is blocked, so nothing was kept.
    }
    // A round waits, paused, while the game is closed or its tab is hidden.
    const check = () => {
      setOpen(playing());
      if (!playing() || document.hidden) setPaused(true);
    };
    window.addEventListener("game", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.removeEventListener("game", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  // Only once the game is opened. The résumé doesn't need it.
  useEffect(() => {
    if (!open || network) return;
    loadNetwork().then(
      (loaded) => {
        setNetwork(loaded);
        setFailed(false);
      },
      () => setFailed(true),
    );
  }, [open, network]);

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

  // Orders fall one at a time.
  const scale = frame?.scale;
  useEffect(() => {
    if (!network || !scale || !running || waiting.length >= MAX_WAITING) return;
    const timer = setTimeout(() => {
      const id = count + 1;
      setCount(id);
      const room = { w: (TAG.w + 12) / scale, h: (TAG.h + 24) / scale };
      setWaiting((all) => [...all, nextOrder(network, id, all, room)]);
    }, count === 0 ? 500 : waiting.length < 2 ? 1100 : 5000);
    return () => clearTimeout(timer);
  }, [network, scale, running, count, waiting]);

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

  // One order is always chosen, so there are always prices to compare.
  const chosen = waiting.find((order) => order.id === chosenId) ?? waiting[0] ?? null;
  // Grouped again only for another order or balance, so no row moves under the pointer as the hours run out.
  const groups = useMemo(
    () => (network && chosen ? compare(network, chosen, balance, ROUND - clock.current) : []),
    [network, chosen, balance],
  );

  useGame(root, {
    clock, services, trips,
    running: running && count > 0,
    offers: groups.flatMap((group) => group.offers.map(({ trip }) => trip.hours)),
    pixel: frame ? 2 / frame.scale : 1,
    sides: frame ? [-frame.left / frame.scale, (frame.width - frame.left) / frame.scale] : [0, 0],
    onArrive: arrive,
    onTick: () => {
      const now = Math.min(ROUND, Math.ceil(ROUND - clock.current));
      setHour(now);
      if (now !== hour && CALLS.includes(now)) setNews(`${now} hours left.`);
    },
    onEnd: () => setPart("end"),
  });

  const tripFor = (vehicle: Vehicle, order: Order) => (network ? planTrip(network, vehicle, order) : null);

  /** What stops this vehicle from taking this order, or null. */
  const obstacle = (trip: Trip | null) =>
    !trip ? "No route" : trip.hours > ROUND - clock.current ? "After the end" : services.length >= MAX_RUNNING ? "All out" : trip.cost > balance ? `Need ${money(trip.cost)}` : null;

  const send = (vehicle: Vehicle, order: Order) => {
    const trip = tripFor(vehicle, order);
    setHeld(null);
    setChosenId(null);
    if (!running || !waiting.includes(order) || !trip || obstacle(trip)) return;
    setServices((all) => [...all, { id: order.id, vehicle: vehicle.id, order, began: clock.current }]);
    setWaiting((all) => all.filter((o) => o.id !== order.id));
    setBalance((had) => had - trip.cost);
    setNews(`${order.name} left ${order.from} with ${vehicle.name}.`);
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
      "--city": `${Math.max(12, Math.min(width - 12, x - Math.max(6, Math.min(frame!.width - width - 6, x - width / 2))))}px`,
    };
  };

  /** For a vehicle being dragged: the round goes on meanwhile. */
  const latest = useRef({ waiting, tagAt, send });
  useEffect(() => {
    latest.current = { waiting, tagAt, send };
  });

  const press = (event: ReactPointerEvent, vehicle: Vehicle) => {
    if (event.button !== 0 || !network) return;
    const [x0, y0] = [event.clientX, event.clientY];
    const touch = event.pointerType === "touch";
    // A finger picks a vehicle up by its picture. Elsewhere up and down scroll the list.
    const scrolls = touch && !(event.target as Element).closest(".side");
    let moving = false;
    let over: Order | null = null;
    justDragged.current = false;

    const move = (now: PointerEvent) => {
      const [dx, dy] = [now.clientX - x0, now.clientY - y0];
      if (!moving) {
        if (Math.hypot(dx, dy) < 6 || (scrolls && Math.abs(dy) > Math.abs(dx))) return;
        moving = true;
        justDragged.current = true;
        setHeld(vehicle);
        setDragging(true);
      }
      if (ghost.current) ghost.current.style.transform = `translate(${now.clientX}px, ${now.clientY - (touch ? 34 : 0)}px)`;
      const box = map.current!.getBoundingClientRect();
      const [x, y] = [now.clientX - box.left, now.clientY - box.top];
      let least = REACH;
      over = null;
      for (const order of latest.current.waiting) {
        const { left, top, width } = latest.current.tagAt(order);
        const far = Math.hypot(x - Math.max(left, Math.min(left + width, x)), y - Math.max(top, Math.min(top + TAG.h, y)));
        if (far < least) [least, over] = [far, order];
      }
      setOverId((over as Order | null)?.id ?? null);
    };
    const stop = (done: boolean) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", cancel);
      if (!moving) return;
      // A click can follow the drop. It isn't a choice.
      setTimeout(() => (justDragged.current = false));
      setDragging(false);
      setOverId(null);
      setHeld(null);
      if (done && over) latest.current.send(vehicle, over);
    };
    const drop = () => stop(true);
    const cancel = () => stop(false);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", cancel);
  };

  /** A new round, at once. */
  const restart = () => {
    clock.current = LANDING;
    setHour(ROUND);
    setCount(0);
    setBalance(BALANCE);
    setDelivered(0);
    setWaiting([]);
    setServices([]);
    setPaid([]);
    setChosenId(null);
    setHeld(null);
    setNews("New game.");
    setPaused(false);
    setRound(round + 1);
    setPart("play");
  };

  const begin = (name: string) => {
    setPlayer(name);
    if (name) {
      keepName(name);
      nameVisit(name);
    }
    restart();
  };

  // The dialog that had the focus is gone.
  useEffect(() => {
    if (part === "play") root.current!.parentElement!.focus({ preventScroll: true });
  }, [part]);

  const target = paused ? null : dragging ? (waiting.find((order) => order.id === overId) ?? null) : chosen;
  // Until one is pointed at, the map shows the first offer's route.
  const shown = held ?? groups[0]?.offers[0].vehicle ?? null;
  const way = shown && target ? tripFor(shown, target) : null;

  const estimate = (order: Order, trip: Trip | null) =>
    obstacle(trip) ?? `${hours(trip!.hours)}${isLate(order, trip!.hours) ? ", late" : ""}, ${money(trip!.cost)}`;

  return (
    <section
      ref={root}
      className="game relative h-full overflow-hidden bg-sky text-white"
      data-paused={paused || undefined}
      aria-label="Transport game"
    >
      <Panel
        order={chosen}
        groups={groups}
        shown={shown}
        full={services.length >= MAX_RUNNING}
        left={ROUND - clock.current}
        onPress={press}
        onPick={(vehicle) => !justDragged.current && chosen && send(vehicle, chosen)}
        onPoint={(vehicle) => !dragging && setHeld(vehicle)}
      >
        <div className="panel-top">
          <p className="panel-name">{player || "Guest"}</p>
          <div role="timer" className="panel-clock" data-last={hour <= 10 || undefined}>
            <b>{hour}</b> {hour === 1 ? "hour left" : "hours left"}
          </div>
          <p className="panel-money">{money(balance)}</p>
          <p className="tabular-nums text-muted">{delivered} delivered</p>
        </div>
        <div className="panel-actions">
          <Leave />
          <button type="button" onClick={() => setPaused(!paused)}>
            {paused ? "Play" : "Pause"}
          </button>
          <button type="button" onClick={restart}>
            New game
          </button>
        </div>
      </Panel>

      <div ref={map} className="game-map">
        {frame && <Ground open={open} frame={frame} network={network} />}
        <GameMap
          network={network}
          services={services}
          trips={trips}
          chosen={target}
          held={shown}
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
          frame={frame}
          cars={frame && frame.width < 600 ? 2 : 3}
        />
        {network &&
          frame &&
          waiting.map((order) => (
            <button
              key={order.id}
              type="button"
              className="order"
              style={{ ...tagAt(order), height: TAG.h }}
              aria-pressed={order === target}
              aria-label={`${order.name}, ${order.from} to ${order.to}, ${money(order.pay)} within ${hours(order.within)}`}
              onClick={() => setChosenId(order.id)}
            >
              <span>
                <b>
                  {order.name} to {order.to}
                </b>
                {dragging && order === target ? estimate(order, way) : `${money(order.pay)} in ${hours(order.within)}`}
              </span>
            </button>
          ))}
        {network &&
          frame &&
          paid.map(({ id, city, text }) => (
            <span key={id} className="paid" aria-hidden="true" style={{ left: Math.max(52, Math.min(frame.width - 52, at(city).x)), top: at(city).y - 28 }}>
              {text}
            </span>
          ))}
      </div>

      <div ref={ghost} className="ghost" hidden={!dragging} aria-hidden="true">
        {held && <Side vehicle={held} />}
      </div>

      {open && part === "start" && <Start onStart={begin} />}
      {open && part === "end" && (
        <Finish
          balance={balance}
          delivered={delivered}
          player={player}
          own={added?.round === round ? added.row : null}
          onAdded={(row) => setAdded({ round, row })}
          onRestart={restart}
        />
      )}

      {failed && (
        <p className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 bg-ink px-4 py-3 font-medium text-paper">
          The map&apos;s routes didn&apos;t load. Refresh to try again.
        </p>
      )}
      <p className="sr-only" aria-live="polite">
        {news}
      </p>
    </section>
  );
}

/** Land and tracks. They are painted once for each window size, and again when night falls, under the live map. */
function Ground({ open, frame, network }: { open: boolean; frame: Frame; network: Network | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [picture, setPicture] = useState<HTMLImageElement | null>(null);
  const night = useSyncExternalStore(onNight, isNight, () => false);
  useEffect(() => {
    if (open && !picture) loadTerrain().then(setPicture, () => {}); // Without it the map has no land, and the game still works.
  }, [open, picture]);
  useEffect(() => {
    if (picture && network && frame.width) paintTerrain(canvas.current!, picture, frame, network, night);
  }, [picture, network, frame, night]);
  return (
    <canvas
      ref={canvas}
      className="ground"
      aria-hidden="true"
      style={{ width: Math.ceil(frame.width / CELL) * CELL, height: Math.ceil(frame.height / CELL) * CELL }}
    />
  );
}
