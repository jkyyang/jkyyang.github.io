import { vehicles, type Vehicle } from "@/data/vehicles";
import { fleet, type Service } from "./game";
import { goesWest, type Layout } from "./layout";
import type { Sheets } from "./load";
import { cellAt, trackCells, type Frame } from "./pixels";
import type { Round } from "./round";
import { covered, pointAt, type Track } from "./track";

const INK = "#0e1a30";
const WHITE = "#ffffff";

/** The way in question is bold: sleepers for a railway, one line for a flight. */
function boldRoute(g: CanvasRenderingContext2D, track: Track, frame: Frame, plane: boolean) {
  const cells = trackCells(track, frame);
  g.fillStyle = INK;
  for (const [x, y] of cells) g.fillRect(x - 1, y - 1, 4, 4);
  g.fillStyle = WHITE;
  cells.forEach(([x, y], i) => (plane || i % 6 < 3) && g.fillRect(x, y, 2, 2));
}

/** The way of a vehicle that is out is thin: a line behind it and dots ahead. */
function thinRoute(g: CanvasRenderingContext2D, track: Track, frame: Frame, share: number) {
  const cells = trackCells(track, frame);
  const upto = Math.floor(cells.length * share);
  g.globalAlpha = 0.75;
  g.fillStyle = WHITE;
  cells.forEach(([x, y], i) => (i < upto || i % 4 === 0) && g.fillRect(x, y, 1, 1));
  g.globalAlpha = 1;
}

function city(g: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  for (const [r, colour] of [[radius + 1, INK], [radius, WHITE]] as const) {
    g.fillStyle = colour;
    g.fillRect(x - r, y - r + 1, 2 * r + 1, 2 * r - 1);
    g.fillRect(x - r + 1, y - r, 2 * r - 1, 2 * r + 1);
  }
}

/** Draws a vehicle. One is as dark as the night, so there its light is added twice more, as src/app/globals.css does by a filter. */
function lit(g: CanvasRenderingContext2D, { id }: Vehicle, night: boolean, draw: () => void) {
  draw();
  if (!night || id !== "jet-navy") return;
  g.globalCompositeOperation = "lighter";
  draw();
  draw();
  g.globalCompositeOperation = "source-over";
}

/** Always level, as a picture that is turned loses its pixels. Going west it is turned over. Near a side of the map it keeps whole. */
function sprite(g: CanvasRenderingContext2D, sheets: Sheets, { vehicle, track }: Service, at: [number, number], layout: Layout, night: boolean) {
  const [sheet, w, h] = layout.stack ? [sheets.tiny, 34, 14] : [sheets.rows, 48, 16];
  const x = Math.max(w / 2, Math.min(layout.frame.width - w / 2, at[0]));
  g.save();
  g.translate(x, at[1] - (vehicle.kind === "plane" ? h - 3 : h - 2));
  if (goesWest(track)) g.scale(-1, 1);
  lit(g, vehicle, night, () => g.drawImage(sheet, 0, vehicles.indexOf(vehicle) * h, w, h, -w / 2, 0, w, h));
  g.restore();
}

/** Where a vehicle is now, in art pixels, and how much of its way lies behind it. */
export function placeOf({ track, began, hours }: Service, clock: number, frame: Frame) {
  const share = covered((clock - began) / hours);
  const [x, y] = pointAt(track, share * track.length);
  return { share, at: [Math.round(x * frame.scale + frame.left), Math.round(y * frame.scale + frame.top)] as [number, number] };
}

/** Everything that moves on the map: routes, cities, trains, and planes over them. */
export function paintMap(g: CanvasRenderingContext2D, round: Round, layout: Layout, sheets: Sheets | null, night: boolean) {
  const { frame, stack } = layout;
  const { network, phase, out, clock, target } = round;
  g.clearRect(0, 0, frame.width, frame.height);
  if (!network || phase === "start" || phase === "end") return;
  const places = out.map((service) => ({ service, ...placeOf(service, clock, frame) }));
  for (const { service, share } of places) thinRoute(g, service.track, frame, share);
  const ends = phase === "play" && target ? [target.from, target.to] : [];
  const { shown } = round;
  if (ends.length && target && shown) {
    // All trains take the same way, and all planes. An order has both among its offers.
    const { kind } = shown.vehicle;
    boldRoute(g, target.offers.find(({ vehicle }) => vehicle.kind === kind)!.track, frame, kind === "plane");
  }
  for (const [name, [, x, y]] of Object.entries(network.cities)) city(g, ...cellAt(frame, x, y), ends.includes(name) ? 3 : stack ? 1 : 2);
  if (!sheets) return;
  places.sort((a, b) => Number(a.service.vehicle.kind === "plane") - Number(b.service.vehicle.kind === "plane"));
  for (const { service, at } of places) sprite(g, sheets, service, at, layout, night);
}

/** A plane that has just been sent. It runs along its bay, lifts its nose and leaves over the map. */
export interface Flight {
  vehicle: Vehicle;
  /** Where it stood, in art pixels. */
  x: number;
  y: number;
  seconds: number;
}

/** Draws the planes that leave, and drops those that are gone. Columns shift by whole pixels, so nothing is turned. */
export function paintFlights(g: CanvasRenderingContext2D, flights: Flight[], { width, height, big }: Layout, sheets: Sheets, night: boolean) {
  g.clearRect(0, 0, width, height);
  const [sheet, w, h] = big ? [sheets.planes, 184, 49] : [sheets["planes-small"], 148, 40];
  return flights.filter(({ vehicle, x, y, seconds }) => {
    const left = Math.round(x + 800 * seconds ** 2);
    if (left > width) return false;
    const airborne = Math.max(0, seconds - 0.16);
    const nose = Math.min(0.3, airborne * 1.1);
    const top = Math.round(y) - Math.round(620 * airborne ** 2);
    const lift = (column: number) => Math.round((column - w * 0.3) * nose);
    for (let from = 0, to = 1; from < w; from = to++) {
      while (to < w && lift(to) === lift(from)) to++;
      lit(g, vehicle, night, () => g.drawImage(sheet, from, fleet.plane.indexOf(vehicle) * h, to - from, h, left + from, top - lift(from), to - from, h));
    }
    return true;
  });
}

/** The round clock. Blue is the time left, and red in the last hours. */
export function paintClock(canvas: HTMLCanvasElement, left: number, whole: number, last: boolean, face: HTMLImageElement | null) {
  const size = face ? 24 : 11;
  if (canvas.width !== size) canvas.width = canvas.height = size;
  const g = canvas.getContext("2d")!;
  const middle = (size - 1) / 2;
  const gone = (1 - left / whole) * 2 * Math.PI;
  g.clearRect(0, 0, size, size);
  if (face) g.drawImage(face, 0, 0);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const [dx, dy] = [x - middle, y - middle];
      const far = dx * dx + dy * dy;
      if (far > (face ? 50 : 30)) continue;
      const angle = (Math.atan2(dx, -dy) + 2 * Math.PI) % (2 * Math.PI);
      const inside = far <= (face ? 50 : 19);
      if (inside && angle >= gone) g.fillStyle = last ? "#d5342e" : "#2f74dd";
      else if (face) continue;
      else g.fillStyle = inside ? WHITE : INK;
      g.fillRect(x, y, 1, 1);
    }
}
