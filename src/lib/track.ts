/** A line cut into even steps, so a vehicle's place on it is a lookup. */
export interface Track {
  xs: number[];
  ys: number[];
  length: number;
  d: string;
}

const STEP = 3;

function resample(xs: number[], ys: number[]): [number[], number[]] {
  const [outX, outY] = [[xs[0]], [ys[0]]];
  let need = STEP;
  for (let i = 1; i < xs.length; i++) {
    const [dx, dy] = [xs[i] - xs[i - 1], ys[i] - ys[i - 1]];
    const span = Math.hypot(dx, dy);
    let at = need;
    for (; at <= span; at += STEP) {
      outX.push(xs[i - 1] + (dx * at) / span);
      outY.push(ys[i - 1] + (dy * at) / span);
    }
    need = at - span;
  }
  outX.push(xs[xs.length - 1]);
  outY.push(ys[ys.length - 1]);
  return [outX, outY];
}

/** Rounds off the survey's small kinks. The reach shrinks near the ends, which keeps both in place. */
const smooth = (values: number[]) =>
  values.map((_, i) => {
    const reach = Math.min(3, i, values.length - 1 - i);
    let sum = 0;
    for (let j = i - reach; j <= i + reach; j++) sum += values[j];
    return sum / (2 * reach + 1);
  });

/** Reads a path of the form "Mx yLx y…", as findRoute and flight return. */
export function makeTrack(path: string): Track {
  const numbers = path.slice(1).split(/[L ]/).map(Number);
  let xs = numbers.filter((_, i) => i % 2 === 0);
  let ys = numbers.filter((_, i) => i % 2 === 1);
  [xs, ys] = resample(xs, ys);
  [xs, ys] = resample(smooth(xs), smooth(ys));
  return {
    xs,
    ys,
    length: (xs.length - 1) * STEP,
    d: `M${xs.map((x, i) => `${x.toFixed(1)} ${ys[i].toFixed(1)}`).join("L")}`,
  };
}

export function pointAt({ xs, ys }: Track, distance: number): [number, number] {
  const last = xs.length - 1;
  const at = Math.max(0, Math.min(last, distance / STEP));
  const i = Math.min(last - 1, Math.floor(at));
  const f = at - i;
  return [xs[i] + (xs[i + 1] - xs[i]) * f, ys[i] + (ys[i + 1] - ys[i]) * f];
}

const RAMP = 0.14;

/** Share of the way covered after share `t` of the time: speed up, cruise, brake. */
export function covered(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  if (t < RAMP) return (t * t) / (2 * RAMP * (1 - RAMP));
  if (t > 1 - RAMP) return 1 - covered(1 - t);
  return (t - RAMP / 2) / (1 - RAMP);
}

/** Speed at the same moment, from 0 when standing to 1 when cruising. */
export const speedAt = (t: number) => Math.max(0, Math.min(1, t / RAMP, (1 - t) / RAMP));
