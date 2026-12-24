import type { Track } from "./track";

/** How the map's drawing units land on the screen. The game measures everything in art pixels: src/lib/layout.ts. */
export interface Frame {
  scale: number;
  left: number;
  top: number;
  width: number;
  height: number;
}

type Cell = [number, number];

/** The art pixel a point of the drawing falls in. */
export const cellAt = ({ scale, left, top }: Frame, x: number, y: number): Cell => [Math.floor(x * scale + left), Math.floor(y * scale + top)];

/** A stepped line one pixel wide: corners are cut, so it never looks thick. */
export function stepped(xs: number[], ys: number[], frame: Frame): Cell[] {
  const cells: Cell[] = [];
  const last = xs.length - 1;
  for (let i = 0; i <= last; i++) {
    const [ax, ay] = [xs[i], ys[i]];
    const [bx, by] = i < last ? [xs[i + 1], ys[i + 1]] : [ax, ay];
    const parts = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * frame.scale * 3));
    for (let k = 0; k < (i < last ? parts : 1); k++) {
      const f = k / parts;
      const cell = cellAt(frame, ax + (bx - ax) * f, ay + (by - ay) * f);
      const n = cells.length;
      if (n && cells[n - 1][0] === cell[0] && cells[n - 1][1] === cell[1]) continue;
      if (n > 1 && Math.abs(cells[n - 2][0] - cell[0]) <= 1 && Math.abs(cells[n - 2][1] - cell[1]) <= 1) cells.pop();
      cells.push(cell);
    }
  }
  return cells;
}

const known = new WeakMap<Track, { frame: Frame; cells: Cell[] }>();

/** The pixels of a route, worked out once for each size of the map. */
export function trackCells(track: Track, frame: Frame) {
  let found = known.get(track);
  if (found?.frame !== frame) known.set(track, (found = { frame, cells: stepped(track.xs, track.ys, frame) }));
  return found.cells;
}
