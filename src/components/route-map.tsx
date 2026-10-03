"use client";

import { useEffect, useMemo, useState } from "react";
import { flight } from "@/lib/flight";
import { findRoute, type Network } from "@/lib/rail";

const WIDTH = 1000;
const HEIGHT = 1041;
const INK = "#0e1a30";
const YELLOW = "#ffcb1f";

type Mode = "train" | "plane";

const about = (km: number) => `${(Math.round(km / 10) * 10).toLocaleString("en-CA")} km`;

export function RouteMap() {
  const [network, setNetwork] = useState<Network | null>(null);
  const [failed, setFailed] = useState(false);
  const [mode, setMode] = useState<Mode>("train");
  const [from, setFrom] = useState("Vancouver");
  const [to, setTo] = useState("Hamilton");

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

  let result = "Loading the network…";
  if (failed) result = "The route finder didn't load. Refresh to try again.";
  else if (from === to) result = "Pick two different cities.";
  else if (trip && mode === "train") result = `About ${about(trip.rail.km)} by rail, on ${trip.rail.carriers.join(", ")}`;
  else if (trip) result = `About ${about(trip.air.km)} by air, ${about(trip.rail.km - trip.air.km)} shorter than by rail`;
  else if (network) result = "No route between these cities.";

  return (
    <div>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="block h-auto w-full"
        role="img"
        aria-label={`Map of North America's main rail lines. ${from} to ${to}: ${result}`}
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
                <text
                  x={left ? x + 14 : x - 14}
                  y={mode === "train" ? y - 34 : y + 56}
                  textAnchor={left ? "end" : "start"}
                  className="fill-white text-[36px] font-semibold"
                  stroke={INK}
                  strokeWidth="9"
                  strokeLinejoin="round"
                  paintOrder="stroke"
                >
                  {city}
                </text>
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
                <path d="M-46-12H-4V12H-46Z" />
                <path fill={YELLOW} d="M2-12H34Q46-12 46 0T34 12H2Z" />
                <path fill={INK} strokeWidth="0" d="M26-8h6q7 8 0 16h-6z" />
              </>
            ) : (
              <path d="M44 0C38-6 28-6 20-6H10L-12-42H-22L-10-6H-28L-38-18H-44L-39 0L-44 18H-38L-28 6H-10L-22 42H-12L10 6H20C28 6 38 6 44 0Z" />
            )}
          </g>
        )}
      </svg>
      <fieldset className="mt-4 flex">
        <legend className="sr-only">Travel by</legend>
        {(["train", "plane"] as const).map((option) => (
          <label
            key={option}
            className="flex h-12 flex-1 cursor-pointer items-center justify-center border-2 border-white text-lg font-semibold has-[:checked]:border-livery has-[:checked]:bg-livery has-[:checked]:text-ink has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2"
          >
            <input
              type="radio"
              name="mode"
              id={option}
              checked={mode === option}
              onChange={() => setMode(option)}
              className="sr-only"
            />
            {option === "train" ? "Train" : "Plane"}
          </label>
        ))}
      </fieldset>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <CitySelect id="from" label="From" value={from} cities={cities} onChange={setFrom} />
        <CitySelect id="to" label="To" value={to} cities={cities} onChange={setTo} />
      </div>
      <p className="mt-3 text-xl font-semibold" aria-live="polite">
        {result}
      </p>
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
  return (
    <label htmlFor={props.id} className="min-w-0 text-base">
      {props.label}
      <select
        id={props.id}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        className="mt-1 block h-12 w-full rounded-none bg-white px-3 text-lg font-medium text-ink"
      >
        {props.cities.map((city) => (
          <option key={city}>{city}</option>
        ))}
      </select>
    </label>
  );
}
