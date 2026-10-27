"use client";

import { FlapLabel, labelWidth, LABEL_HEIGHT } from "@/components/flaps";
import { airports } from "@/data/airports";
import { vehicleById, type Vehicle } from "@/data/vehicles";
import type { Order, Service, Trip } from "@/lib/game";
import { airportAt } from "@/lib/flight";
import type { Network } from "@/lib/rail";
import type { Track } from "@/lib/track";

const INK = "#0e1a30";
const PLANE = "M44 0C38-6 28-6 20-6H10L-12-42H-22L-10-6H-28L-38-18H-44L-39 0L-44 18H-38L-28 6H-10L-22 42H-12L10 6H20C28 6 38 6 44 0Z";
/** The part of the map every screen shows, in drawing units. */
export const VIEW = { x: 45, y: 165, width: 985, height: 640 };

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

/**
 * A route, drawn the way an atlas draws it: a railway is a thin line with ties across it, a flight a thin plain arc.
 * With `service` it is under way: the whole route is faint, and useGame brightens the part already travelled.
 */
function Line({ plane, trip, size, service }: { plane: boolean; trip: Trip; size: number; service?: number }) {
  const { d } = trip.track;
  const width = (plane ? 2 : 2.4) * size;
  return (
    <g fill="none" stroke="#fff" strokeLinejoin="round">
      <g className="fade" opacity={service ? 0.5 : 1}>
        <path d={d} strokeWidth={width} />
        {!plane && <path d={d} strokeWidth={9 * size} strokeDasharray={`${1.8 * size} ${8.2 * size}`} />}
      </g>
      {service && <path d={d} data-line={service} pathLength={1} strokeWidth={width * 1.5} strokeDasharray="0 2" />}
    </g>
  );
}

function Pieces({ vehicle, goods }: { vehicle: Vehicle; goods: string }) {
  const load = <image href={`/art/orders/${goods}.svg`} x="-17" y="-34" width="34" height="34" />;
  const outline = { stroke: INK, strokeWidth: 2.4, strokeLinejoin: "round" as const };
  if (vehicle.kind === "plane") {
    return (
      <>
        <path d={PLANE} fill={INK} opacity="0.28" />
        <g>
          <path d={PLANE} fill={vehicle.body} {...outline} strokeWidth="4" />
          <path d="M-28-6 -38-18H-44L-39 0-44 18H-38L-28 6Z" fill={vehicle.nose} />
        </g>
        {load}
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
      {load}
    </>
  );
}

export function GameMap(props: {
  network: Network | null;
  services: Service[];
  trips: Map<number, Trip>;
  chosen: Order | null;
  /** Both ways to carry the chosen order. */
  ways: { vehicle: Vehicle; trip: Trip | null }[];
  waiting: Order[];
  size: number;
  /** The part of the map the ticket hides, in map units. */
  hidden: Box | null;
  home: { city: string; x: number; y: number };
}) {
  const { network, services, trips, chosen, ways, size } = props;
  const flying = (s: Service) => Number(vehicleById(s.vehicle).kind === "plane");
  const pieces = [...services].sort((a, b) => flying(a) - flying(b) || a.id - b.id);

  // Trains leave from a city, planes from its airport. Labels are placed one after another, clear of each other.
  const labels: { text: string; box: Box }[] = [];
  const ports = new Map<string, [number, number]>();
  if (network) {
    const taken = props.waiting.map(({ from }) => {
      const [, x, y] = network.cities[from];
      return { x: x - 34 * size, y: y - 76 * size, w: 68 * size, h: 76 * size };
    });
    if (props.hidden) taken.push(props.hidden);
    const label = (text: string, x: number, y: number, track: Track) => {
      const box = placeLabel(text, x, y, track, size, taken);
      labels.push({ text, box });
      taken.push(box);
    };
    const [rail, air] = ways.map((way) => way.trip);
    if (chosen && rail) {
      for (const city of [chosen.to, chosen.from]) label(city, network.cities[city][1], network.cities[city][2], rail.track);
    }
    const flights = services.filter(flying).map(({ id, order }) => ({ order, trip: trips.get(id) }));
    if (chosen && air) flights.unshift({ order: chosen, trip: air });
    for (const { order, trip } of flights) {
      for (const city of [order.to, order.from]) {
        const { code } = airports[city];
        if (!trip || ports.has(code)) continue;
        const at = airportAt(network, city);
        ports.set(code, at);
        label(code, ...at, trip.track);
      }
    }
  }

  return (
    <svg
      viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`}
      className="absolute inset-0 h-full w-full overflow-visible"
      aria-hidden="true"
    >
      <image href="/rail/land.svg" x="-191" y="-300" width="2091" height="1700" />
      <image href="/rail/network.svg" width="1000" height="915" opacity="0.2" />
      {network && (
        <line
          x1={network.cities[props.home.city][1]}
          y1={network.cities[props.home.city][2]}
          x2={props.home.x}
          y2={props.home.y}
          stroke="#fff"
          strokeWidth={1.6 * size}
        />
      )}
      {services.map((service) => {
        const trip = trips.get(service.id);
        return trip && <Line key={service.id} plane={flying(service) === 1} trip={trip} size={size} service={service.id} />;
      })}
      {chosen &&
        ways.map(({ vehicle, trip }) => trip && <Line key={`${chosen.id}${vehicle.kind}`} plane={vehicle.kind === "plane"} trip={trip} size={size} />)}
      {network &&
        Object.entries(network.cities).map(([city, [, x, y]]) => {
          const end = city === chosen?.from || city === chosen?.to;
          return (
            <circle key={city} cx={x} cy={y} r={(end ? 6 : 3.4) * size} fill="#fff" stroke={INK} strokeWidth={end ? 2.5 * size : 0} />
          );
        })}
      {[...ports].map(([code, [x, y]]) => (
        <g key={code} transform={`translate(${x} ${y}) scale(${size})`}>
          <rect x="-10" y="-10" width="20" height="20" fill={INK} stroke="#fff" strokeWidth="2" />
          <path d={PLANE} fill="#fff" transform="rotate(-90) scale(0.165)" />
        </g>
      ))}
      {pieces.map((service) => (
        <g key={service.id} data-service={service.id}>
          {trips.has(service.id) && <Pieces vehicle={vehicleById(service.vehicle)} goods={service.order.goods} />}
        </g>
      ))}
      {labels.map(({ text, box }, i) => (
        <FlapLabel key={i} text={text} x={box.x} y={box.y} size={size} />
      ))}
    </svg>
  );
}
