"use client";

import { useMemo } from "react";
import { airports } from "@/data/airports";
import { vehicleById, type Vehicle } from "@/data/vehicles";
import type { Order, Service, Trip } from "@/lib/game";
import { airportAt } from "@/lib/flight";
import type { Network } from "@/lib/rail";
import { CELL, cellAt, squares, trackCells, type Frame } from "@/lib/pixels";
import type { Track } from "@/lib/track";

const INK = "#0e1a30";
/** A small plane pointing up, on a 12 by 12 grid. */
const AIRPORT = "M-1-5H1V-2H2V-1H4V1H1V3H2V4H-2V3H-1V1H-4V-1H-2V-2H-1Z";
/** The part of the map every screen shows, in drawing units. Vancouver and Halifax stand about as far from its sides. */
export const VIEW = { x: -20, y: 165, width: 1110, height: 640 };

type Box = { x: number; y: number; w: number; h: number };

const overlap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/** Names are in the pixel type, 20px on the screen. These are estimates, close enough to place them. */
const labelWidth = (text: string) => text.length * 8.2 + 6;
const LABEL_HEIGHT = 20;

/** Puts a city's name where it hides nothing and stays on the map. `px` is one screen pixel in drawing units. */
function placeLabel(city: string, x: number, y: number, track: Track, px: number, taken: Box[], frame: Frame): Box {
  const [w, h] = [labelWidth(city) * px, LABEL_HEIGHT * px];
  const edge = { left: -frame.left * px, top: -frame.top * px, right: (frame.width - frame.left) * px, bottom: (frame.height - frame.top) * px };
  let best: Box = { x: 0, y: 0, w, h };
  let least = Infinity;
  // Close to the city first, then further out.
  for (const far of [11, 20, 34, 62]) {
    const away = far * px;
    for (const [left, top] of [
      [x - w / 2, y + away],
      [x - w / 2, y - away - h],
      [x + away, y - h / 2],
      [x - away - w, y - h / 2],
      [x - 12 * px, y + away],
      [x - w + 12 * px, y + away],
      [x - 12 * px, y - away - h],
      [x - w + 12 * px, y - away - h],
    ]) {
      const box = {
        x: Math.max(edge.left + 6 * px, Math.min(edge.right - w - 6 * px, left)),
        y: Math.max(edge.top + 6 * px, Math.min(edge.bottom - h - 6 * px, top)),
        w,
        h,
      };
      let cost = far + (Math.abs(box.x - left) + Math.abs(box.y - top)) / px;
      for (const other of taken) {
        const hidden = overlap(box, other);
        if (hidden) cost += 1000 + hidden / px / px;
      }
      track.xs.forEach((tx, i) => {
        const ty = track.ys[i];
        if (tx > box.x && tx < box.x + w && ty > box.y && ty < box.y + h) cost += 3;
      });
      if (cost < least) [least, best] = [cost, box];
    }
  }
  return best;
}

/** One art pixel as the unit, from the corner of the map. */
const onGrid = ({ scale, left, top }: Frame) => `translate(${-left / scale} ${-top / scale}) scale(${CELL / scale})`;

/**
 * A route in stepped pixels: a railway in dark and light sleepers, a flight as one white great circle.
 * With `service` it is under way: the whole route is faint, and useGame brightens the part already travelled.
 */
function Line({ plane, trip, frame, service }: { plane: boolean; trip: Trip; frame: Frame; service?: number }) {
  const { track } = trip;
  const { all, dark, light, cells, at } = useMemo(() => {
    const line = trackCells(track, frame);
    return {
      all: squares(line.cells),
      dark: squares(line.cells.filter((_, i) => i % 4 > 1)),
      light: squares(line.cells.filter((_, i) => i % 4 < 2)),
      cells: line.cells.map((cell) => squares([cell])).join(" "),
      at: line.at.map((share) => share.toFixed(4)).join(" "),
    };
  }, [track, frame]);
  return (
    <g transform={onGrid(frame)} fill="#fff">
      <g className="fade" opacity={service ? 0.5 : 1}>
        {plane ? <path d={all} /> : <path d={light} />}
        {!plane && <path d={dark} fill={INK} />}
      </g>
      {service && <path data-line={service} data-cells={cells} data-at={at} />}
    </g>
  );
}

/** The vehicle in pixels, drawn facing right. A train's front comes first, then its cars. */
function Pieces({ vehicle, cars }: { vehicle: Vehicle; cars: number }) {
  const sprite = (part: number) => `/art/sprites/${vehicle.id}-${part}.png`;
  if (vehicle.kind === "plane") return <image data-vehicle={vehicle.id} href={sprite(0)} x="-32" y="-10" width="64" height="19" />;
  // Freight cars differ, and a streetcar has two ends. Coaches are all alike.
  const mixed = vehicle.role === "freight" || vehicle.id === "ttc";
  return [0, 1, mixed ? 2 : 1].slice(0, cars).map((part, i) => {
    const width = i ? 26 : 28;
    return <image key={i} href={sprite(part)} x={-width / 2} y="-12" width={width} height="14" />;
  });
}

export function GameMap(props: {
  network: Network | null;
  services: Service[];
  trips: Map<number, Trip>;
  /** The order a vehicle is held over, or null. */
  chosen: Order | null;
  held: Vehicle | null;
  way: Trip | null;
  /** Where the waiting orders' tags are, in map units, to keep names clear of them. */
  tags: Box[];
  size: number;
  frame: Frame | null;
  /** How many pieces a train has, its front included. */
  cars: number;
}) {
  const { network, services, trips, chosen, held, way, frame } = props;
  const flying = (s: Service) => Number(vehicleById(s.vehicle).kind === "plane");
  const pieces = [...services].sort((a, b) => flying(a) - flying(b) || a.id - b.id);

  // Trains leave from a city, planes from its airport. Labels are placed one after another, clear of each other.
  const labels: { text: string; box: Box }[] = [];
  const ports = new Map<string, [number, number]>();
  const px = frame ? 1 / frame.scale : 1;
  if (network && frame) {
    const dot = 7 * px;
    const dots = Object.values(network.cities).map(([, x, y]) => ({ x: x - dot, y: y - dot, w: 2 * dot, h: 2 * dot }));
    const taken = [...props.tags, ...dots];
    const label = (text: string, x: number, y: number, track: Track) => {
      const box = placeLabel(text, x, y, track, px, taken, frame);
      labels.push({ text, box });
      taken.push(box);
    };
    if (chosen && way) label(chosen.to, network.cities[chosen.to][1], network.cities[chosen.to][2], way.track);
    const flights = services.filter(flying).map(({ id, order }) => ({ order, trip: trips.get(id) }));
    if (chosen && way && held?.kind === "plane") flights.unshift({ order: chosen, trip: way });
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
      <g shapeRendering="crispEdges">
        {frame &&
          services.map((service) => {
            const trip = trips.get(service.id);
            return trip && <Line key={service.id} plane={flying(service) === 1} trip={trip} frame={frame} service={service.id} />;
          })}
        {frame && chosen && way && <Line key={`${chosen.id}${held?.kind}`} plane={held?.kind === "plane"} trip={way} frame={frame} />}
        {network &&
          frame &&
          Object.entries(network.cities).map(([city, [, x, y]]) => {
            const [cx, cy] = cellAt(frame, x, y);
            const end = city === chosen?.from || city === chosen?.to;
            return (
              <g key={city} transform={`${onGrid(frame)} translate(${cx + 0.5} ${cy + 0.5}) scale(0.5)`}>
                <path d={end ? "M-3-4H3V-3H4V3H3V4H-3V3H-4V-3H-3Z" : "M-2-3H2V-2H3V2H2V3H-2V2H-3V-2H-2Z"} fill={INK} />
                <path d={end ? "M-2-3H2V-2H3V2H2V3H-2V2H-3V-2H-2Z" : "M-1-2H1V-1H2V1H1V2H-1V1H-2V-1H-1Z"} fill="#fff" />
              </g>
            );
          })}
        {frame &&
          [...ports].map(([code, [x, y]]) => {
            const [cx, cy] = cellAt(frame, x, y);
            return (
              <g key={code} transform={`${onGrid(frame)} translate(${cx + 0.5} ${cy + 0.5}) scale(0.5)`}>
                <path d="M-5-6H5V-5H6V5H5V6H-5V5H-6V-5H-5Z" fill={INK} />
                <path d={AIRPORT} fill="#fff" />
              </g>
            );
          })}
      </g>
      {pieces.map((service) => (
        <g key={service.id} data-service={service.id} className="sprite">
          {trips.has(service.id) && <Pieces vehicle={vehicleById(service.vehicle)} cars={props.cars} />}
        </g>
      ))}
      {labels.map(({ text, box }, i) => (
        <text key={i} className="map-name" x={box.x + box.w / 2} y={box.y + 16 * px} textAnchor="middle" fontSize={20 * px} strokeWidth={4 * px}>
          {text}
        </text>
      ))}
    </svg>
  );
}
