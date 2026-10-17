"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { FlapLabel, Flaps } from "@/components/flaps";
import { trains } from "@/data/trains";
import { flight } from "@/lib/flight";
import { findRoute, type Network } from "@/lib/rail";

const WIDTH = 1000;
const HEIGHT = 915;
const INK = "#0e1a30";
const YELLOW = "#ffcb1f";

type Mode = "train" | "plane";

const about = (km: number) => `${(Math.round(km / 10) * 10).toLocaleString("en-CA")} km`;

/** The first screen: the intro (children) beside the map, a train, and the board that controls the map. */
export function RouteMap({ children }: { children: ReactNode }) {
  const [network, setNetwork] = useState<Network | null>(null);
  const [failed, setFailed] = useState(false);
  const [mode, setMode] = useState<Mode>("train");
  const [from, setFrom] = useState("Vancouver");
  const [to, setTo] = useState("Hamilton");
  const [train, setTrain] = useState(trains[0]);

  useEffect(() => {
    fetch("/rail/network.json")
      .then((response) => {
        if (!response.ok) throw new Error(`network.json: ${response.status}`);
        return response.json();
      })
      .then(setNetwork)
      .catch(() => setFailed(true));
  }, []);

  const trip = useMemo(() => {
    if (!network || from === to) return null;
    const rail = findRoute(network, from, to);
    return rail && { rail, air: flight(network, from, to) };
  }, [network, from, to]);
  const path = trip && (mode === "train" ? trip.rail.path : trip.air.path);
  const cities = network ? Object.keys(network.cities) : [from, to];

  // `note` is the sentence for screen readers and problems. The board shows distance and railroads as cards.
  let note = "Loading the network…";
  let distance = "";
  let via = "";
  if (failed) note = "The route finder didn't load. Refresh to try again.";
  else if (from === to) note = "Pick two different cities.";
  else if (trip) {
    const km = mode === "train" ? trip.rail.km : trip.air.km;
    distance = about(km);
    via = mode === "train" ? trip.rail.carriers.join(" ") : "GREAT CIRCLE";
    note =
      mode === "train"
        ? `About ${distance} by rail, on ${trip.rail.carriers.join(", ")}.`
        : `About ${distance} by air, ${about(trip.rail.km - trip.air.km)} shorter than by rail.`;
  } else if (network) note = "No route between these cities.";

  return (
    <>
      <div className="page grid flex-1 gap-x-10 gap-y-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:pr-0">
        <div className="relative z-10 self-center pt-4 lg:py-6">{children}</div>
        <div className="relative lg:min-h-[320px]">
          {/* The view is cropped to the cities. On a wide screen the track beyond it runs on to the edges. */}
          <svg
            viewBox="50 180 970 620"
            className="block w-full lg:absolute lg:inset-0 lg:h-full lg:overflow-visible"
            role="img"
            aria-label={`Map of North America's main rail lines, ${from} to ${to}. ${note}`}
          >
        <image
          href="/rail/network.svg"
          width={WIDTH}
          height={HEIGHT}
          opacity={mode === "train" ? 0.75 : 0.35}
        />
        {path && (
          <g key={`${mode}-${from}-${to}`}>
            <path d={path} fill="none" stroke={INK} strokeWidth="13" strokeLinejoin="round" />
            <path
              className="route"
              d={path}
              pathLength={1}
              fill="none"
              stroke={YELLOW}
              strokeWidth="6"
              strokeLinejoin="round"
            />
          </g>
        )}
        {network &&
          [from, to].map((city, i) => {
            const [, x, y] = network.cities[city];
            const left = x > WIDTH * 0.7;
            return (
              <g key={i}>
                <circle cx={x} cy={y} r="11" fill="#fff" stroke={INK} strokeWidth="6" />
                <FlapLabel text={city} x={left ? x + 14 : x - 14} y={mode === "train" ? y - 62 : y + 26} end={left} />
              </g>
            );
          })}
        {path && (
          <g
            key={`${mode}-${from}-${to}-vehicle`}
            className="vehicle"
            style={{ offsetPath: `path("${path}")` }}
            fill="#fff"
            stroke={INK}
            strokeWidth="5"
            strokeLinejoin="round"
          >
            {mode === "train" ? (
              <>
                <path fill={train.body} d="M-46-12H-4V12H-46Z" />
                <path fill={train.nose} d="M2-12H34Q46-12 46 0T34 12H2Z" />
                <path fill={INK} strokeWidth="0" d="M26-8h6q7 8 0 16h-6z" />
              </>
            ) : (
              <path d="M44 0C38-6 28-6 20-6H10L-12-42H-22L-10-6H-28L-38-18H-44L-39 0L-44 18H-38L-28 6H-10L-22 42H-12L10 6H20C28 6 38 6 44 0Z" />
            )}
          </g>
        )}
          </svg>
        </div>
      </div>
      <div className="relative z-10 flex h-[clamp(68px,12svh,150px)] flex-none justify-end">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={train.id} src={`/art/trains/${train.id}.svg`} alt="" className="train h-full w-auto max-w-none" />
      </div>
      <div className="relative z-10 flex-none bg-ink pb-5 pt-2">
        <div className="page">
          <div className="grid grid-cols-1 items-end gap-x-5 gap-y-3 sm:grid-cols-2 lg:grid-cols-[13fr_13fr_9fr_13fr]">
            <CitySelect id="from" label="From" value={from} cities={cities} onChange={setFrom} />
            <CitySelect id="to" label="To" value={to} cities={cities} onChange={setTo} />
            <BoardField label="Distance" text={distance} length={9} />
            <BoardField label={mode === "train" ? "Railroads" : "Route"} text={via} length={13} />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Choices
              legend="Travel by"
              name="mode"
              options={[
                { id: "train", name: "Train" },
                { id: "plane", name: "Plane" },
              ]}
              value={mode}
              onChange={(id) => setMode(id as Mode)}
            />
            <Choices
              legend="Train on the track"
              name="fleet"
              options={trains}
              value={train.id}
              onChange={(id) => setTrain(trains.find((t) => t.id === id) ?? trains[0])}
            />
          </div>
          <p className={trip && !failed ? "sr-only" : "mt-3 font-medium text-livery"} aria-live="polite">
            {note}
          </p>
        </div>
      </div>
    </>
  );
}

function BoardField({ label, text, length }: { label: string; text: string; length: number }) {
  return (
    <div className="min-w-0">
      <span className="text-[15px]">{label}</span>
      {/* Below the wide layout every field is 13 cards across, so a shorter one takes its share. */}
      <div className={length < 13 ? "w-[69%] lg:w-full" : ""}>
        <Flaps text={text} length={length} />
      </div>
    </div>
  );
}

function Choices(props: {
  legend: string;
  name: string;
  options: { id: string; name: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <fieldset className="flex min-w-0 max-w-full flex-wrap gap-1.5">
      <legend className="sr-only">{props.legend}</legend>
      {props.options.map((option) => (
        <label
          key={option.id}
          className="flex h-11 flex-none cursor-pointer items-center whitespace-nowrap bg-[#23304a] px-3.5 font-medium hover:bg-[#33415a] has-[:checked]:bg-livery has-[:checked]:text-ink has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-white"
        >
          <input
            type="radio"
            name={props.name}
            id={option.id}
            checked={props.value === option.id}
            onChange={() => props.onChange(option.id)}
            className="sr-only"
          />
          {option.name}
        </label>
      ))}
    </fieldset>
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
    <label htmlFor={props.id} className="relative block min-w-0 focus-within:outline focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-livery">
      <span className="flex justify-between text-[15px]">
        {props.label}
        <span aria-hidden="true" className="text-livery">
          Change ▾
        </span>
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
