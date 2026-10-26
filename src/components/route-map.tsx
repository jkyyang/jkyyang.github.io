"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Flaps } from "@/components/flaps";
import { GameMap, VIEW } from "@/components/game-map";
import { Scene } from "@/components/scene";
import { vehicles, type Vehicle } from "@/data/vehicles";
import {
  earned, firstJob, firstServices, MAX_RUNNING, nextJob, planTrip, serviceTrip, type Service, type Trip,
} from "@/lib/game";
import type { Network } from "@/lib/rail";
import { useGame } from "@/lib/use-game";

const money = (amount: number) => `$${amount.toLocaleString("en-CA")}`;
const hours = (count: number) => `${Math.round(count)} ${Math.round(count) === 1 ? "hour" : "hours"}`;
const fleet = {
  train: vehicles.filter((v) => v.kind === "train"),
  plane: vehicles.filter((v) => v.kind === "plane"),
};
type Kind = Vehicle["kind"];

/** The first screen: the intro (children) beside the map, and a small game about moving cargo. */
export function RouteMap({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [network, setNetwork] = useState<Network | null>(null);
  const [failed, setFailed] = useState(false);
  const [running, setRunning] = useState(true);
  const [size, setSize] = useState(1);

  const [services, setServices] = useState(firstServices);
  const [job, setJob] = useState(firstJob);
  const [kind, setKind] = useState<Kind>("train");
  const [livery, setLivery] = useState({ train: 0, plane: 0 });
  const [sent, setSent] = useState(0);
  const [balance, setBalance] = useState(1000);
  const [paid, setPaid] = useState<{ id: number; city: string; text: string }[]>([]);
  const [news, setNews] = useState("");

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setRunning(false);
    fetch("/rail/network.json")
      .then((response) => {
        if (!response.ok) throw new Error(`network.json: ${response.status}`);
        return response.json();
      })
      .then(setNetwork)
      .catch(() => setFailed(true));
  }, []);

  // On a small map the pieces are drawn larger, or they would be specks.
  useEffect(() => {
    const map = root.current?.querySelector("svg[role=img]");
    if (!map) return;
    const watch = new ResizeObserver(([{ contentRect }]) => {
      const scale = Math.min(contentRect.width / VIEW.width, contentRect.height / VIEW.height);
      setSize(Math.max(0.7, Math.min(1.9, 0.72 / scale)));
    });
    watch.observe(map);
    return () => watch.disconnect();
  }, []);

  const trips = useMemo(() => {
    const planned = new Map<number, Trip>();
    if (!network) return planned;
    for (const service of services) {
      const trip = serviceTrip(network, service);
      if (trip) planned.set(service.id, trip);
    }
    return planned;
  }, [network, services]);

  const offers = {
    train: network && planTrip(network, "train", job.from, job.to),
    plane: network && planTrip(network, "plane", job.from, job.to),
  };
  const vehicle = fleet[kind][livery[kind]];
  const offer = offers[kind];
  const onTheWay = services.filter((s) => s.job).length;

  const arrive = (service: Service, trip: Trip) => {
    if (!service.job) return;
    const late = Math.round(trip.hours) > service.job.within;
    const pay = earned(service.job, trip.hours);
    setServices((all) => all.filter((s) => s.id !== service.id));
    setBalance((had) => had + pay);
    setNews(`${service.job.cargo} delivered to ${service.to}${late ? " late" : ""}: ${money(pay)}.`);
    setPaid((all) => [...all.slice(-3), { id: service.id, city: service.to, text: `+${money(pay)}` }]);
  };
  useGame(root, services, trips, running, size, arrive);

  const send = () => {
    if (!network || !offer || offer.cost > balance) return;
    setServices((all) => [...all, { id: 100 + sent, vehicle: vehicle.id, from: job.from, to: job.to, job }]);
    setBalance((had) => had - offer.cost);
    setNews(`${job.cargo} left ${job.from} by ${kind}.`);
    setSent(sent + 1);
    setJob(nextJob(network, job));
    setRunning(true);
  };

  const turn = (which: Kind, by: number) => {
    const count = fleet[which].length;
    setLivery((now) => ({ ...now, [which]: (now[which] + by + count) % count }));
    setKind(which);
  };

  return (
    <div ref={root} className="flex flex-1 flex-col">
      <div className="page grid flex-1 gap-x-10 gap-y-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:pr-0">
        <div className="relative z-10 self-center pt-4 lg:pb-4 lg:pt-1">{children}</div>
        <div className="relative -mx-[clamp(20px,4vw,80px)] lg:mx-0 lg:min-h-[260px]">
          <GameMap
            network={network}
            services={services}
            trips={trips}
            job={job}
            vehicle={vehicle}
            offer={offer}
            paid={paid}
            size={size}
            label={`Map of North America with trains and planes carrying cargo. The next job is ${job.from} to ${job.to}.`}
          />
        </div>
      </div>

      <Scene vehicle={vehicle} turn={sent} />

      <div className="relative z-10 flex-none bg-ink">
        <div className="page grid gap-x-[clamp(24px,3vw,56px)] gap-y-5 py-5 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:items-center">
          <div>
            <p className="text-lg font-semibold leading-snug">
              {job.cargo} for {money(job.pay)}, within {hours(job.within)}
            </p>
            <p className="sr-only">
              From {job.from} to {job.to}
            </p>
            {/* The longest name holds the width, so the panel doesn't jump from job to job. */}
            <div className="mt-2 grid gap-1.5 lg:min-w-[calc(13*(clamp(20px,1.6vw,32px)+2px))]">
              <Flaps text={job.from} />
              <Flaps text={job.to} />
            </div>
          </div>

          <fieldset className="grid min-w-0 grid-cols-2 gap-3">
            <legend className="sr-only">Send it by</legend>
            {(["train", "plane"] as const).map((which) => {
              const own = fleet[which][livery[which]];
              const trip = offers[which];
              return (
                <div key={which} className="choice">
                  <label htmlFor={which} className="block cursor-pointer">
                    <input
                      type="radio"
                      name="kind"
                      id={which}
                      checked={kind === which}
                      onChange={() => setKind(which)}
                      className="sr-only"
                    />
                    <span className={`choice-art ${which}`} style={{ backgroundImage: `url(/art/vehicles/${own.id}.svg)` }} />
                    <span className="flex flex-wrap justify-between gap-x-4 px-3 pt-2 text-lg font-semibold leading-snug">
                      <span>{which === "train" ? "Train" : "Plane"}</span>
                      <span>{trip ? `${hours(trip.hours)}, ${money(trip.cost)}` : "\u00a0"}</span>
                    </span>
                  </label>
                  <div className="flex items-center justify-between">
                    <Turn label={`Previous ${which}`} d="M7 1 2 6l5 5" onClick={() => turn(which, -1)} />
                    <span className="min-w-0 truncate text-[15px]">{own.name}</span>
                    <Turn label={`Next ${which}`} d="M2 1l5 5-5 5" onClick={() => turn(which, 1)} />
                  </div>
                </div>
              );
            })}
          </fieldset>

          <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 lg:w-44">
            <p className="text-3xl font-semibold tabular-nums leading-none">{money(balance)}</p>
            <button type="button" className="h-11 px-2 text-[15px] font-medium hover:underline" onClick={() => setRunning(!running)}>
              {running ? "Pause" : "Play"}
            </button>
            <button
              type="button"
              onClick={send}
              disabled={!offer || onTheWay >= MAX_RUNNING || offer.cost > balance}
              className="col-span-2 h-14 bg-sky text-xl font-semibold hover:bg-white hover:text-ink disabled:bg-white/15 disabled:text-white/70"
            >
              {onTheWay >= MAX_RUNNING ? "All out" : offer && offer.cost > balance ? `Need ${money(offer.cost)}` : "Send"}
            </button>
          </div>
          {failed && <p className="font-medium">The map&apos;s routes didn&apos;t load. Refresh to try again.</p>}
          <p className="sr-only" aria-live="polite">
            {news}
          </p>
        </div>
      </div>
    </div>
  );
}

function Turn({ label, d, onClick }: { label: string; d: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="flex h-11 w-11 flex-none items-center justify-center opacity-70 hover:opacity-100">
      <svg viewBox="0 0 9 12" className="h-3" aria-hidden="true">
        <path d={d} fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    </button>
  );
}
