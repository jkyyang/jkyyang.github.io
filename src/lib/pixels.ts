import type { Track } from "./track";

/** One pixel of the map's art, in CSS pixels. */
export const CELL = 4;

/** How the map's drawing units land on the screen, inside the map's box. */
export interface Frame {
  scale: number;
  left: number;
  top: number;
  width: number;
  height: number;
}

/** The art pixel a point of the drawing falls in. */
export const cellAt = ({ scale, left, top }: Frame, x: number, y: number): [number, number] => [
  Math.floor((x * scale + left) / CELL),
  Math.floor((y * scale + top) / CELL),
];

/** A stepped line one pixel wide: corners are cut, so it never looks thick. `at` is how far along each pixel lies, 0 to 1. */
export function stepped(xs: number[], ys: number[], frame: Frame): { cells: [number, number][]; at: number[] } {
  const cells: [number, number][] = [];
  const at: number[] = [];
  const last = xs.length - 1;
  for (let i = 0; i <= last; i++) {
    const [ax, ay] = [xs[i], ys[i]];
    const [bx, by] = i < last ? [xs[i + 1], ys[i + 1]] : [ax, ay];
    const parts = Math.max(1, Math.ceil((Math.hypot(bx - ax, by - ay) * frame.scale) / (CELL / 3)));
    for (let k = 0; k < (i < last ? parts : 1); k++) {
      const f = k / parts;
      const cell = cellAt(frame, ax + (bx - ax) * f, ay + (by - ay) * f);
      const n = cells.length;
      if (n && cells[n - 1][0] === cell[0] && cells[n - 1][1] === cell[1]) continue;
      if (n > 1 && Math.abs(cells[n - 2][0] - cell[0]) <= 1 && Math.abs(cells[n - 2][1] - cell[1]) <= 1) {
        cells.pop();
        at.pop();
      }
      cells.push(cell);
      at.push((i + f) / last);
    }
  }
  return { cells, at };
}

export const squares = (cells: [number, number][]) => cells.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join("");

export const trackCells = (track: Track, frame: Frame) => stepped(track.xs, track.ys, frame);

/** Brightens the part of a route a vehicle has covered. The path keeps its pixels in `data-cells`, and where each lies in `data-at`. */
const read = new WeakMap<Element, { source: string; cells: string[]; at: number[]; shown: number }>();
export function travelled(path: Element | null, share: number) {
  const source = path?.getAttribute("data-cells");
  if (!path || !source) return;
  let line = read.get(path);
  if (line?.source !== source) {
    line = { source, cells: source.split(" M").map((d, i) => (i ? `M${d}` : d)), at: path.getAttribute("data-at")!.split(" ").map(Number), shown: -1 };
    read.set(path, line);
  }
  let n = 0;
  while (n < line.at.length && line.at[n] <= share) n++;
  if (n === line.shown) return;
  line.shown = n;
  path.setAttribute("d", line.cells.slice(0, n).join(""));
}
