import type { Entry } from "@/data/experience";

// The diagram is drawn in units, 100 to a year, and scales with the page. x is always a date.
export const FIRST_YEAR = 2019;
export const YEARS = 9;
export const WIDTH = YEARS * 100;
export const HEIGHT = 116;
/** Years past the edge of the page, there for whoever pulls the line along. */
export const AHEAD = 6;
/** The job after graduation: the track is planned from this date, and its station stands just past the edge. */
export const NEXT = { from: "2027-05", at: 912, width: 230 };

// Study runs above, work below. Three months of track is as long as the two work tracks are apart,
// so the crossings between them are at 45 degrees.
export const STUDY = 30;
export const WORK = 74;
const LOWER = 99;

export const CARS = 3;
export const CAR = 26;
export const PITCH = 29;
/** The two trains leave coupled, study in front. */
export const COUPLED = CARS * PITCH;

// On a phone the line changes sides in a yard of parallel tracks. In pixels: their distances from the top of the yard.
export const YARD = [32, 60, 88, 116, 144];
export const THROUGH = 2;
/** The rail's middle from the edge of the page. */
export const RAIL = 12;

export type Line = "work" | "study";
type Point = [number, number];
/** x, y, and how early the curve through it begins. */
type Corner = [number, number, number?];

/** "2026-01" or "2026-12-22" to units. An end date includes its month. A year alone is its middle. */
export function toUnits(date: string, edge: "start" | "end" = "start") {
  const [year, month, day] = date.split("-").map(Number);
  const months = !month ? 6 : day ? month - 1 + day / 31 : edge === "start" ? month - 1 : month;
  return (year - FIRST_YEAR + months / 12) * 100;
}

/** A track through the corners, each eased into a curve. `at` gives the point a distance along it. */
export function lay(corners: Corner[]) {
  const toward = (a: Corner, b: Corner, by: number): Point => {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [a[0] + ((b[0] - a[0]) * by) / length, a[1] + ((b[1] - a[1]) * by) / length];
  };
  const spot = ([x, y]: Corner): Point => [x, y];
  let d = `M${spot(corners[0])}`;
  const points: Point[] = [spot(corners[0])];
  for (let i = 1; i < corners.length - 1; i++) {
    const corner = spot(corners[i]);
    const ease = corners[i][2] ?? 14;
    const enter = toward(corner, corners[i - 1], ease);
    const leave = toward(corner, corners[i + 1], ease);
    d += `L${enter}Q${corner} ${leave}`;
    for (let t = 0; t <= 1; t += 0.1) {
      const mix = (axis: 0 | 1) => (1 - t) ** 2 * enter[axis] + 2 * t * (1 - t) * corner[axis] + t * t * leave[axis];
      points.push([mix(0), mix(1)]);
    }
  }
  const last = spot(corners[corners.length - 1]);
  points.push(last);
  d += `L${last}`;

  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  const between = (i: number, f: number): Point => [
    points[i - 1][0] + (points[i][0] - points[i - 1][0]) * f,
    points[i - 1][1] + (points[i][1] - points[i - 1][1]) * f,
  ];
  return {
    d,
    length: lengths[lengths.length - 1],
    at(distance: number) {
      let i = 1;
      while (i < points.length - 1 && lengths[i] < distance) i++;
      return between(i, (distance - lengths[i - 1]) / (lengths[i] - lengths[i - 1]));
    },
    /** The distance at which the track reaches x. */
    reach(x: number) {
      let i = 1;
      while (i < points.length - 1 && points[i][0] < x) i++;
      const f = (x - points[i - 1][0]) / (points[i][0] - points[i - 1][0]);
      return lengths[i - 1] + f * (lengths[i] - lengths[i - 1]);
    },
  };
}

type Track = ReturnType<typeof lay>;

export function plan(experience: Entry[], education: Entry[]) {
  const runsOf = (entries: Entry[], line: Line) =>
    entries
      .flatMap((entry) =>
        entry.runs.map((run, i) => ({
          entry,
          line,
          again: i > 0,
          from: toUnits(run.start),
          to: toUnits(run.end, "end"),
          y: line === "work" ? WORK : STUDY,
        })),
      )
      .sort((a, b) => a.from - b.from);

  const study = runsOf(education, "study");
  const work = runsOf(experience, "work");
  // Two jobs at once: the later one takes the lower track.
  work.forEach((run, i) => {
    if (i && work[i - 1].y === WORK && work[i - 1].to > run.from) run.y = LOWER;
  });

  // Both trains come in from the left edge of the page.
  const start: Corner[] = [[-400, STUDY]];
  const corners: Corner[] = [...start];
  let y = STUDY;
  for (const run of work) {
    if (run.y !== y) corners.push([run.from - Math.abs(run.y - y), y], [run.from, run.y]);
    y = run.y;
  }
  const workEnd = Math.max(...work.map((run) => run.to));
  corners.push([WIDTH + AHEAD * 100, y]);
  const distinct = corners.filter(
    ([x, y], i) => !i || Math.hypot(x - corners[i - 1][0], y - corners[i - 1][1]) > 0.01,
  );

  const studyEnd = Math.max(...study.map((run) => run.to));
  const workTrack = lay(distinct);
  return {
    runs: [...study, ...work],
    workStart: work[0].from,
    workEnd,
    ahead: `M${workEnd} ${y}H${WIDTH + AHEAD * 100}`,
    studyStart: study[0].from,
    studyEnd,
    junction: work[0].from - (WORK - STUDY),
    /** The work track from where it leaves the study line to its last curve. */
    branch: workTrack.d.replace(/^M[^L]*L/, "M").replace(/L[^L]*$/, ""),
    approach: lay([...start, [studyEnd, STUDY]]).d,
    tracks: { work: workTrack, study: lay([...start, [studyEnd + 100, STUDY]]) },
  };
}

export type Plan = ReturnType<typeof plan>;

/** Where the trains are on a date: the noses, as distances along their tracks. */
export function parked({ tracks, workEnd, studyEnd }: Plan, today: string) {
  const x = toUnits(today);
  return {
    study: tracks.study.reach(Math.min(x, studyEnd)),
    work: tracks.work.reach(Math.min(x, workEnd)),
  };
}

/** A car stands on two bogies, so it turns with the track under it. */
export function stand(track: Track, nose: number, car: number) {
  const front = track.at(nose - car * PITCH - 5);
  const rear = track.at(nose - car * PITCH - CAR + 5);
  const unit = 100 / WIDTH;
  const x = ((front[0] + rear[0]) / 2) * unit;
  const y = ((front[1] + rear[1]) / 2) * unit;
  const turn = Math.atan2(front[1] - rear[1], front[0] - rear[0]);
  return `translate(${x.toFixed(4)}cqw, ${y.toFixed(4)}cqw) rotate(${turn.toFixed(4)}rad)`;
}

export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const filled = (x: number, from: number, to: number) => clamp((x - from) / (to - from));
