"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Flaps } from "@/components/flaps";
import { GameMap, VIEW } from "@/components/game-map";
import { Scene } from "@/components/scene";
import { shelves, vehicleById, vehicles, type Vehicle } from "@/data/vehicles";
import { firstServices, MAX_SERVICES, planTrip, SPEED, type Service, type Trip } from "@/lib/game";
import type { Network } from "@/lib/rail";
import { useGame } from "@/lib/use-game";

const about = (km: number) => `${(Math.round(km / 10) * 10).toLocaleString("en-CA")} km`;
const button =
  "flex h-11 items-center justify-center whitespace-nowrap px-3 font-medium hover:bg-white/15 disabled:opacity-40 aria-pressed:bg-white aria-pressed:text-ink";

/** The first screen: the intro (children) beside a map of running trains and planes, and the controls. */
export function RouteMap({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [network, setNetwork] = useState<Network | null>(null);
  const [failed, setFailed] = useState(false);
  const [services, setServices] = useState(firstServices);
  const [activeId, setActiveId] = useState(firstServices[firstServices.length - 1].id);
  const [pace, setPace] = useState(1);
  const [size, setSize] = useState(1);
  const active = services.find((s) => s.id === activeId) ?? services[services.length - 1];
  const vehicle = vehicleById(active.vehicle);
  const [shelf, setShelf] = useState<Vehicle["shelf"]>(vehicle.shelf);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPace(0);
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
      const trip = planTrip(network, service);
      if (trip) planned.set(service.id, trip);
    }
    return planned;
  }, [network, services]);
  useGame(root, services, trips, active.id, pace, size);

  const trip = trips.get(active.id);
  const cities = network ? Object.keys(network.cities) : [active.from, active.to];

  const change = (part: Partial<Service>) =>
    setServices((all) => all.map((s) => (s.id === active.id ? { ...s, ...part, head: 0 } : s)));

  // Picking a city on the map sends the vehicle on from where it was going.
  const goTo = (city: string) => {
    if (city !== active.to) change({ from: active.to, to: city });
  };

  const follow = (id: number) => {
    const service = services.find((s) => s.id === id);
    if (!service) return;
    setActiveId(id);
    setShelf(vehicleById(service.vehicle).shelf);
  };

  const addVehicle = () => {
    const id = Math.max(...services.map((s) => s.id)) + 1;
    const next = vehicles[(vehicles.findIndex((v) => v.id === active.vehicle) + 9) % vehicles.length];
    const others = cities.filter((city) => city !== active.to);
    const to = others[Math.floor(Math.random() * others.length)];
    setServices([...services, { id, vehicle: next.id, from: active.to, to, head: 0 }]);
    setActiveId(id);
    setShelf(next.shelf);
  };

  let note = "Loading the network…";
  if (failed) note = "The route finder didn't load. Refresh to try again.";
  else if (active.from === active.to) note = "Pick two different cities.";
  else if (trip) {
    note = `${vehicle.name}, ${active.from} to ${active.to}: about ${about(trip.km)}, ${Math.round(trip.hours) === 1 ? "1 hour" : `${Math.round(trip.hours)} hours`}.`;
    if (trip.carriers.length) note += ` On ${trip.carriers.join(", ")} track.`;
  } else if (network) note = "No route between these cities.";

  return (
    <div ref={root} className="flex flex-1 flex-col">
      <div className="page grid flex-1 gap-x-10 gap-y-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:pr-0">
        <div className="pointer-events-none relative z-10 self-center pt-4 lg:pb-4 lg:pt-1 [&_a]:pointer-events-auto">{children}</div>
        <div className="relative -mx-[clamp(20px,4vw,80px)] lg:mx-0 lg:min-h-[260px]">
          <GameMap
            network={network}
            services={services}
            trips={trips}
            active={active}
            size={size}
            label={`Map of North America with trains and planes running. ${note}`}
            onCity={goTo}
            onService={follow}
          />
        </div>
      </div>

      <Scene vehicle={vehicle} />

      <div className="relative z-10 flex-none bg-ink pb-3 pt-1.5">
        <div className="page">
          <div className="grid items-center gap-x-8 gap-y-1 lg:grid-cols-[auto_minmax(0,1fr)_auto]">
            <p data-clock className="w-32 text-lg font-semibold tabular-nums">
              Day 1, 08:00
            </p>
            <Journey service={active} stops={trip?.stops ?? []} />
            <div className="-mx-3 flex flex-wrap lg:mx-0">
              <button type="button" className={button} aria-pressed={pace === 0} onClick={() => setPace(0)}>
                Pause
              </button>
              <button type="button" className={button} aria-pressed={pace === 1} onClick={() => setPace(1)}>
                Play
              </button>
              <button type="button" className={button} aria-pressed={pace === 4} onClick={() => setPace(4)}>
                Fast
              </button>
              <button
                type="button"
                className={`${button} lg:ml-4`}
                onClick={addVehicle}
                disabled={!network || services.length >= MAX_SERVICES}
              >
                Add vehicle
              </button>
              <button
                type="button"
                className={button}
                onClick={() => setServices(services.filter((s) => s.id !== active.id))}
                disabled={services.length < 2}
              >
                Remove
              </button>
            </div>
          </div>

          <div className="mt-1 grid items-end gap-x-5 gap-y-3 sm:grid-cols-2 lg:grid-cols-[13fr_13fr_9fr_5fr]">
            <CitySelect id="from" label="From" value={active.from} cities={cities} onChange={(from) => change({ from })} />
            <CitySelect id="to" label="To" value={active.to} cities={cities} onChange={(to) => change({ to })} />
            <div className="grid grid-cols-[9fr_5fr] gap-x-5 lg:contents">
            <BoardField label="Distance" text={trip ? about(trip.km) : ""} length={9} />
            <BoardField label={`At ${SPEED[vehicle.kind]} km/h`} text={trip ? `${Math.round(trip.hours)} H` : ""} length={5} />
            </div>
          </div>

          <div className="mt-2.5 grid gap-x-3 gap-y-1.5 lg:grid-cols-[auto_minmax(0,1fr)]">
            <div className="grid grid-cols-3 lg:grid-cols-1">
              {shelves.map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={shelf === name}
                  onClick={() => setShelf(name)}
                  className={`${button} px-1 text-[15px] lg:h-full lg:min-h-6 lg:justify-start lg:px-3`}
                >
                  {name}
                </button>
              ))}
            </div>
          <fieldset className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
            <legend className="sr-only">Vehicle</legend>
            {vehicles.filter((v) => v.shelf === shelf).map(({ id, name, kind }) => (
              <label key={id} htmlFor={id} className="pick">
                <input
                  type="radio"
                  name="vehicle"
                  id={id}
                  checked={active.vehicle === id}
                  onChange={() => change({ vehicle: id })}
                  className="sr-only"
                />
                <span className={`pick-art ${kind}`} style={{ backgroundImage: `url(/art/vehicles/${id}.svg)` }} />
                <span className="block truncate px-1 py-1 text-[14px] font-medium leading-tight">{name}</span>
              </label>
            ))}
          </fieldset>
          </div>
          <p className={trip && !failed ? "sr-only" : "mt-2 font-medium"} aria-live="polite">
            {note}
          </p>
        </div>
      </div>
    </div>
  );
}

/** Where the chosen vehicle is between its two cities. useGame moves it by setting --at. */
function Journey({ service, stops }: { service: Service; stops: Trip["stops"] }) {
  const all = [{ city: service.from, at: 0 }, ...stops, { city: service.to, at: 1 }];
  return (
    <div data-journey className="journey order-last lg:order-none" aria-hidden="true">
      <span className="journey-line" />
      <span className="journey-done" />
      {all.map(({ city, at }, i) => (
        <span key={`${city}${i}`} className={at > 0 && at < 1 ? "stop max-md:hidden" : "stop"} style={{ left: `${at * 100}%` }}>
          <span className={at === 0 ? "left-0" : at === 1 ? "right-0" : "-translate-x-1/2"}>{city}</span>
        </span>
      ))}
      <span className="journey-now" />
    </div>
  );
}

function BoardField({ label, text, length }: { label: string; text: string; length: number }) {
  return (
    <div className="min-w-0">
      <span className="whitespace-nowrap text-[15px]">{label}</span>
      <Flaps text={text} length={length} />
    </div>
  );
}

function CitySelect(props: {
  id: string;
  label: string;
  value: string;
  cities: string[];
  onChange: (city: string) => void;
}) {
  // The real select lies invisibly over the cards, so the phone and keyboard pickers still work.
  return (
    <label
      htmlFor={props.id}
      className="group relative block min-w-0 focus-within:outline focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-white"
    >
      <span className="flex items-center gap-1.5 text-[15px]">
        {props.label}
        <svg viewBox="0 0 10 6" className="w-2.5 opacity-70 group-hover:opacity-100" aria-hidden="true">
          <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      </span>
      <Flaps text={props.value} length={13} />
      <select
        id={props.id}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        className="absolute inset-0 h-full w-full cursor-pointer text-lg text-ink opacity-0"
      >
        {props.cities.map((city) => (
          <option key={city}>{city}</option>
        ))}
      </select>
    </label>
  );
}
