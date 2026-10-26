"use client";

import { FlapLabel, labelWidth, LABEL_HEIGHT } from "@/components/flaps";
import { vehicleById, type Vehicle } from "@/data/vehicles";
import type { Job, Service, Trip } from "@/lib/game";
import type { Network } from "@/lib/rail";
import type { Track } from "@/lib/track";

const INK = "#0e1a30";
const PLANE = "M44 0C38-6 28-6 20-6H10L-12-42H-22L-10-6H-28L-38-18H-44L-39 0L-44 18H-38L-28 6H-10L-22 42H-12L10 6H20C28 6 38 6 44 0Z";
/** The part of the map every screen shows, in drawing units. */
export const VIEW = { x: 50, y: 180, width: 970, height: 620 };

type Box = { x: number; y: number; w: number; h: number };

const overlap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/** Puts a city's name where it hides the least of the route and stays on the map. */
function placeLabel(city: string, x: number, y: number, track: Track, size: number, taken: Box[]): Box {
  const [w, h] = [labelWidth(city) * size, LABEL_HEIGHT * size];
  const away = 17 * size;
  const spots = [
    [x - w / 2, y - away - h],
    [x - w / 2, y + away],
    [x - 12, y - away - h],
    [x - 12, y + away],
    [x - w + 12, y - away - h],
    [x - w + 12, y + away],
    [x + away, y - h / 2],
    [x - away - w, y - h / 2],
  ];
  let best: Box = { x: 0, y: 0, w, h };
  let least = Infinity;
  for (const [left, top] of spots) {
    const box = {
      x: Math.max(VIEW.x + 6, Math.min(VIEW.x + VIEW.width - w - 6, left)),
      y: Math.max(VIEW.y + 6, Math.min(VIEW.y + VIEW.height - h - 6, top)),
      w,
      h,
    };
    let cost = Math.abs(box.x - left) + Math.abs(box.y - top);
    for (const other of taken) cost += overlap(box, other);
    track.xs.forEach((tx, i) => {
      const ty = track.ys[i];
      if (tx > box.x - 6 && tx < box.x + w + 6 && ty > box.y - 6 && ty < box.y + h + 6) cost += 8;
    });
    if (cost < least) [least, best] = [cost, box];
  }
  return best;
}

/** `rank`: the job on offer, a job on its way, or a vehicle that is only passing. */
function Line({ vehicle, trip, rank, size }: { vehicle: Vehicle; trip: Trip; rank: "offer" | "job" | "other"; size: number }) {
  const { d } = trip.track;
  if (vehicle.kind === "plane") {
    return (
      <path
        d={d}
        className="fade"
        fill="none"
        stroke="#fff"
        strokeLinecap="round"
        strokeOpacity={rank === "other" ? 0.5 : 1}
        strokeWidth={(rank === "offer" ? 4.4 : 2.6) * size}
        strokeDasharray={`${1 * size} ${8 * size}`}
      />
    );
  }
  if (rank === "other") {
    return <path d={d} fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth={2.2 * size} strokeLinejoin="round" />;
  }
  const wide = rank === "offer" ? 1 : 0.6;
  return (
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path d={d} className="route" pathLength={1} stroke="#fff" strokeWidth={9 * wide * size} />
      <path d={d} className="route" pathLength={1} stroke={vehicle.line} strokeWidth={5 * wide * size} />
    </g>
  );
}

function Pieces({ vehicle }: { vehicle: Vehicle }) {
  const outline = { stroke: INK, strokeWidth: 2.4, strokeLinejoin: "round" as const };
  if (vehicle.kind === "plane") {
    return (
      <>
        <path d={PLANE} fill={INK} opacity="0.28" />
        <g>
          <path d={PLANE} fill={vehicle.body} {...outline} strokeWidth="4" />
          <path d="M-28-6 -38-18H-44L-39 0-44 18H-38L-28 6Z" fill={vehicle.nose} />
        </g>
      </>
    );
  }
  return (
    <>
      <g {...outline}>
        <path fill={vehicle.nose} d="M-11-6.500H4Q13-6 13 0T4 6.500H-11Z" />
        <path fill={INK} stroke="none" d="M4-4h2.500q3.500 4 0 8H4z" />
      </g>
      {[0, 1, 2].map((car) => (
        <g key={car} {...outline}>
          <path fill={vehicle.body} d="M-11-6.500H11V6.500H-11Z" />
          <path stroke={INK} strokeOpacity="0.35" strokeWidth="1.6" d="M-8 0H8" />
        </g>
      ))}
    </>
  );
}

export function GameMap(props: {
  network: Network | null;
  services: Service[];
  trips: Map<number, Trip>;
  job: Job;
  vehicle: Vehicle;
  offer: Trip | null;
  paid: { id: number; city: string; text: string }[];
  size: number;
  label: string;
}) {
  const { network, services, trips, job, vehicle, offer, size } = props;
  const flying = (s: Service) => Number(vehicleById(s.vehicle).kind === "plane");
  const pieces = [...services].sort((a, b) => flying(a) - flying(b) || a.id - b.id);

  const names: { city: string; box: Box }[] = [];
  if (network && offer) {
    for (const city of [job.from, job.to]) {
      const [, x, y] = network.cities[city];
      names.push({ city, box: placeLabel(city, x, y, offer.track, size, names.map((n) => n.box)) });
    }
  }

  return (
    <svg
      viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`}
      className="block w-full lg:absolute lg:inset-0 lg:h-full lg:overflow-visible"
      role="img"
      aria-label={props.label}
    >
      <image href="/rail/land.svg" x="-191" y="-300" width="2091" height="1700" />
      <image href="/rail/network.svg" width="1000" height="915" opacity="0.2" />
      {services.map((service) => {
        const trip = trips.get(service.id);
        return (
          trip && (
            <Line
              key={service.id}
              vehicle={vehicleById(service.vehicle)}
              trip={trip}
              rank={service.job ? "job" : "other"}
              size={size}
            />
          )
        );
      })}
      {offer && <Line key={`${vehicle.kind}|${job.from}|${job.to}`} vehicle={vehicle} trip={offer} rank="offer" size={size} />}
      {network &&
        Object.entries(network.cities).map(([city, [, x, y]]) => {
          const end = city === job.from || city === job.to;
          return (
            <circle
              key={city}
              cx={x}
              cy={y}
              r={(end ? 8.5 : 3.4) * size}
              fill="#fff"
              stroke={INK}
              strokeWidth={end ? 4 * size : 0}
            />
          );
        })}
      {pieces.map((service) => (
        <g key={service.id} data-service={service.id}>
          {trips.has(service.id) && <Pieces vehicle={vehicleById(service.vehicle)} />}
        </g>
      ))}
      {names.map(({ city, box }, i) => (
        <FlapLabel key={i} text={city} x={box.x} y={box.y} size={size} />
      ))}
      {network &&
        props.paid.map(({ id, city, text }) => (
          <g key={id} transform={`translate(${network.cities[city][1]} ${network.cities[city][2]}) scale(${size})`}>
            <text className="paid" textAnchor="middle" fontSize="30" fontWeight="600" fill="#fff" stroke={INK} strokeWidth="7" strokeLinejoin="round" paintOrder="stroke">
              {text}
            </text>
          </g>
        ))}
    </svg>
  );
}
