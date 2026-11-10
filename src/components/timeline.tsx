"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import type { Entry } from "@/data/experience";
import styles from "./timeline.module.css";

// The diagram is drawn in units, 100 to a year, and scales with the page. x is always a date.
const FIRST_YEAR = 2019;
const YEARS = 9;
const WIDTH = YEARS * 100;
const HEIGHT = 116;

// Study runs above, work below. Three months of track is as long as the two work tracks are apart,
// so the crossings between them are at 45 degrees.
const STUDY = 30;
const WORK = 74;
const LOWER = 99;

const CARS = 3;
const CAR = 26;
const PITCH = 29;
/** The two trains leave coupled, study in front. */
const COUPLED = CARS * PITCH;

type Line = "work" | "study";
type Point = [number, number];
/** x, y, and how early the curve through it begins. */
type Corner = [number, number, number?];

/** "2026-01" or "2026-12-22" to units. An end date includes its month. A year alone is its middle. */
function toUnits(date: string, edge: "start" | "end" = "start") {
  const [year, month, day] = date.split("-").map(Number);
  const months = !month ? 6 : day ? month - 1 + day / 31 : edge === "start" ? month - 1 : month;
  return (year - FIRST_YEAR + months / 12) * 100;
}

/** A track through the corners, each eased into a curve. `at` gives the point a distance along it. */
function lay(corners: Corner[]) {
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

function plan(experience: Entry[], education: Entry[]) {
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
  corners.push([workEnd + 100, y]);
  const distinct = corners.filter(
    ([x, y], i) => !i || Math.hypot(x - corners[i - 1][0], y - corners[i - 1][1]) > 0.01,
  );

  const studyEnd = Math.max(...study.map((run) => run.to));
  const workTrack = lay(distinct);
  return {
    runs: [...study, ...work],
    workStart: work[0].from,
    workEnd,
    studyEnd,
    junction: work[0].from - (WORK - STUDY),
    /** The work track from where it leaves the study line to its last curve. */
    branch: workTrack.d.replace(/^M[^L]*L/, "M").replace(/L[^L]*$/, ""),
    approach: lay([...start, [studyEnd, STUDY]]).d,
    tracks: { work: workTrack, study: lay([...start, [studyEnd + 100, STUDY]]) },
  };
}

type Plan = ReturnType<typeof plan>;

/** Where the trains are on a date: the noses, as distances along their tracks. */
function parked({ tracks, workEnd, studyEnd }: Plan, today: string) {
  const x = toUnits(today);
  return {
    study: tracks.study.reach(Math.min(x, studyEnd)),
    work: tracks.work.reach(Math.min(x, workEnd)),
  };
}

/** A car stands on two bogies, so it turns with the track under it. */
function stand(track: Track, nose: number, car: number) {
  const front = track.at(nose - car * PITCH - 5);
  const rear = track.at(nose - car * PITCH - CAR + 5);
  const unit = 100 / WIDTH;
  const x = ((front[0] + rear[0]) / 2) * unit;
  const y = ((front[1] + rear[1]) / 2) * unit;
  const turn = Math.atan2(front[1] - rear[1], front[0] - rear[0]);
  return `translate(${x.toFixed(4)}cqw, ${y.toFixed(4)}cqw) rotate(${turn.toFixed(4)}rad)`;
}

const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const filled = (x: number, from: number, to: number) => clamp((x - from) / (to - from));

export function Timeline(props: { experience: Entry[]; education: Entry[]; today: string }) {
  const { experience, education, today } = props;
  const root = useRef<HTMLDivElement>(null);
  const drawing = plan(experience, education);
  const { runs, tracks } = drawing;
  const nose = parked(drawing, today);
  const reached = { work: tracks.work.at(nose.work)[0], study: tracks.study.at(nose.study)[0] };

  useEffect(() => {
    if (!root.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const board = root.current;
    const wide = matchMedia("(min-width: 1100px)");
    let stop = () => {};
    const begin = () => {
      stop();
      stop = wide.matches ? runAcross(board, plan(experience, education)) : runDown(board);
    };
    begin();
    wide.addEventListener("change", begin);
    return () => {
      stop();
      wide.removeEventListener("change", begin);
    };
  }, [experience, education]);

  return (
    <div id="experience" data-screen ref={root} className={styles.board}>
      <div className={styles.plan}>
        <section className={`${styles.above} ${styles.study}`}>
          <h2>Education</h2>
          <Entries entries={education} runs={runs.filter((run) => run.line === "study")} />
        </section>

        <div className={styles.tracks} aria-hidden="true">
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
            {Array.from({ length: YEARS }, (_, i) => {
              const x = i * 100;
              // A post can stand on a year.
              const post = runs.find((run) => run.from === x && !run.again);
              return (
                <g key={i}>
                  <path className={styles.tick} d={`M${x} ${post?.line === "study" ? STUDY : 0}V${post?.line === "work" ? post.y : HEIGHT}`} />
                  <text x={x + 6} y={12}>
                    {FIRST_YEAR + i}
                  </text>
                </g>
              );
            })}
            <path className={`${styles.track} ${styles.work}`} d={drawing.branch} />
            <path className={`${styles.track} ${styles.work}`} d={`M${drawing.workStart} ${WORK}H${drawing.workEnd}`} />
            <path className={`${styles.track} ${styles.study}`} d={drawing.approach} />
            {runs.map((run) => (
              <text key={run.from} className={`${styles.name} ${styles[run.line]}`} x={run.from + 11} y={run.line === "study" ? run.y + 17 : run.y - 8}>
                {run.entry.short}
              </text>
            ))}
          </svg>
          {runs.map((run) => (
            <div
              key={run.from}
              className={`${styles.run} ${styles[run.line]}`}
              style={{ "--x": run.from, "--y": run.y, "--length": run.to - run.from } as CSSProperties}
            >
              <i
                data-run={run.line}
                data-from={run.from}
                data-to={run.to}
                style={{ transform: `scaleX(${filled(reached[run.line], run.from, run.to)})` }}
              />
              <b className={styles.stop} data-at={run.from} data-line={run.line} />
              <b className={styles.end} />
            </div>
          ))}
          {(["work", "study"] as const).map((line) =>
            Array.from({ length: CARS }, (_, i) => (
              <Car key={line + i} line={line} index={i} transform={stand(tracks[line], nose[line], i)} />
            )),
          )}
        </div>

        <section className={`${styles.below} ${styles.work}`}>
          <h2>Experience</h2>
          <Entries entries={experience} runs={runs.filter((run) => run.line === "work")} />
        </section>
      </div>
    </div>
  );
}

function Entries({ entries, runs }: { entries: Entry[]; runs: Plan["runs"] }) {
  const firsts = runs.filter((run) => !run.again);
  // Oldest first, so the train on a phone runs forward in time.
  const inOrder = [...entries].sort((a, b) => a.runs[0].start.localeCompare(b.runs[0].start));
  return (
    <ol>
      {inOrder.map((entry, i) => {
        const { from, y, line } = firsts.find((run) => run.entry === entry)!;
        const next = Math.min(WIDTH, ...firsts.map((run) => run.from).filter((x) => x > from));
        // No room before the next one starts, so the text hangs on the other side of its post.
        const back = next - from < 100;
        const width = back ? 242 : Math.min(next - from, 340);
        return (
          <li
            key={entry.title}
            data-at={from}
            data-line={line}
            className={`${styles.entry} ${back ? styles.back : ""}`}
            style={{ "--at": back ? from - width : from, "--width": width, "--y": y } as CSSProperties}
          >
            <span className={styles.post} aria-hidden="true" />
            <span className={styles.rail} aria-hidden="true">
              {entry.runs.map((run) => (
                <i key={run.start}>
                  <i data-bar />
                </i>
              ))}
            </span>
            {line === "study" && i === 0 && (
              <span className={styles.down} aria-hidden="true">
                {Array.from({ length: CARS }, (_, car) => (
                  <Car key={car} line="study" index={car} transform={`translateY(${-44 * car - 34}px) rotate(90deg)`} />
                ))}
              </span>
            )}
            <div className={styles.about}>
              {/* The place name is in the text, so the crest and the stamp are decoration. */}
              <div className={styles.marks}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/crests/${entry.crest}`} alt="" className={entry.wideCrest ? styles.wideCrest : ""} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/art/marks/${entry.crest.split(".")[0]}.svg`} alt="" className={styles.mark} />
              </div>
              <h3>{entry.title}</h3>
              {entry.team && (
                <p className={styles.place}>{entry.team.url ? <a href={entry.team.url}>{entry.team.name}</a> : entry.team.name}</p>
              )}
              <p className={styles.place}>{entry.url ? <a href={entry.url}>{entry.place}</a> : entry.place}</p>
              {entry.city && <p>{entry.city}</p>}
              <p>{entry.dates}</p>
              {entry.advisor && (
                <p>
                  Advisor: <a href={entry.advisor.url}>{entry.advisor.name}</a>
                </p>
              )}
              {entry.manager && (
                <p>
                  Manager:{" "}
                  <a href={entry.manager.url}>{entry.manager.name}</a>
                </p>
              )}
            </div>
            <div className={styles.keywords}>
              {entry.keywords.map((group) => (
                <div key={group.label}>
                  <h4>{group.label}</h4>
                  <ul>
                    {group.words.map((word) => (
                      <li key={word}>{word}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** A car from above, heading right. Each train has a cab at both ends. */
function Car({ line, index, transform }: { line: Line; index: number; transform: string }) {
  const cab = index === 0 || index === CARS - 1;
  return (
    <span className={`${styles.car} ${styles[line]}`} data-car={line} style={{ transform }}>
      <svg viewBox="0 0 26 12" style={index ? { transform: "scaleX(-1)" } : undefined}>
        <path d={cab ? "M1 .8H16.5C22.5.8 25.3 3 25.3 6S22.5 11.2 16.5 11.2H1Z" : "M1 .8H25V11.2H1Z"} />
        <path className={styles.roof} d={cab ? "M3 3.2H15V8.8H3Z" : "M3 3.2H23V8.8H3Z"} />
        {cab ? (
          <path className={styles.glass} d="M18.2 2.7C21.6 3 23 4.3 23 6S21.6 9 18.2 9.3C19.3 7.2 19.3 4.8 18.2 2.7Z" />
        ) : (
          <path className={styles.vent} d="M6 4.6H11V7.4H6ZM15 4.6H20V7.4H15Z" />
        )}
      </svg>
    </span>
  );
}

/** Position from 0 to 1 for time from 0 to 1. Speed builds over `up` and falls over `down`, with no jolt at either end. */
function ride(time: number, up: number, down: number) {
  const t = clamp(time);
  const ramp = (u: number) => u ** 3 - u ** 4 / 2;
  const total = 1 - (up + down) / 2;
  if (t < up) return (up * ramp(t / up)) / total;
  if (t < 1 - down) return (t - up / 2) / total;
  return 1 - (down * ramp((1 - t) / down)) / total;
}

/** Calls `step` with the seconds since the last frame until it returns false. */
function animate(step: (seconds: number) => boolean) {
  let last = 0;
  let frame = requestAnimationFrame(function tick(now) {
    const seconds = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    if (step(seconds)) frame = requestAnimationFrame(tick);
  });
  return () => cancelAnimationFrame(frame);
}

const close = (element: HTMLElement, closed: boolean) => element.toggleAttribute("data-closed", closed);

/** Calls `look` whenever the board may have moved: scrolled, by anything on the page, or slid into view. */
function watch(board: HTMLElement, look: (event?: Event) => void) {
  const seen = new IntersectionObserver(() => look(new Event("scroll")), { threshold: [0, 0.25, 0.5, 0.75, 1] });
  seen.observe(board);
  addEventListener("scroll", look, { passive: true, capture: true });
  addEventListener("resize", look);
  return () => {
    seen.disconnect();
    removeEventListener("scroll", look, { capture: true });
    removeEventListener("resize", look);
  };
}

/** The wide diagram. One pass: both trains leave coupled, part before the junction, and run to today. */
function runAcross(board: HTMLElement, drawing: Plan) {
  const { tracks, junction } = drawing;
  const zone = board.querySelector<HTMLElement>(`.${styles.tracks}`)!;
  const cars = {
    study: [...zone.querySelectorAll<HTMLElement>("[data-car=study]")],
    work: [...zone.querySelectorAll<HTMLElement>("[data-car=work]")],
  };
  const fills = [...board.querySelectorAll<HTMLElement>("[data-run]")];
  const stations = [...board.querySelectorAll<HTMLElement>("[data-at]")];

  const end = parked(drawing, new Date().toISOString().slice(0, 10));
  const depart = tracks.study.reach(Math.min(...stations.map((station) => Number(station.dataset.at))) - 12);
  const part = tracks.work.reach(junction - 22);

  function pose(study: number, work: number) {
    cars.study.forEach((car, i) => (car.style.transform = stand(tracks.study, study, i)));
    cars.work.forEach((car, i) => (car.style.transform = stand(tracks.work, work, i)));
    const x = { study: tracks.study.at(study)[0], work: tracks.work.at(work)[0] };
    for (const fill of fills) {
      const { run, from, to } = fill.dataset;
      fill.style.transform = `scaleX(${filled(x[run as Line], Number(from), Number(to))})`;
    }
    for (const station of stations) close(station, x[station.dataset.line as Line] < Number(station.dataset.at));
  }

  function poseAt(time: number) {
    if (time < 1.85) {
      const work = depart - COUPLED + (part - depart + COUPLED) * ride(time / 1.9, 0.42, 0.42);
      return pose(work + COUPLED, work);
    }
    const front = part + COUPLED;
    pose(
      front + (end.study - front) * ride((time - 1.85) / 2.1, 0.4, 0.55),
      part + (end.work - part) * ride((time - 2.05) / 2.8, 0.3, 0.5),
    );
  }

  let state: "waiting" | "running" | "done" = "waiting";
  let stop = () => {};
  function look(event?: Event) {
    const { top, bottom, height } = zone.getBoundingClientRect();
    if (state !== "waiting" && event?.type === "scroll" && board.getBoundingClientRect().top > innerHeight) {
      // All of it is back below the screen: the trains return to the start, unseen.
      stop();
      state = "waiting";
      poseAt(0);
    } else if (state !== "done" && bottom < 0) {
      stop();
      state = "done";
      pose(end.study, end.work);
    } else if (state === "waiting" && top + height * 0.7 < innerHeight) {
      state = "running";
      let time = 0;
      stop = animate((seconds) => {
        time += seconds;
        poseAt(time);
        if (time < 4.9) return true;
        state = "done";
        return false;
      });
    }
  }

  poseAt(0);
  look();
  const unwatch = watch(board, look);
  return () => {
    stop();
    unwatch();
    pose(end.study, end.work);
  };
}

/** The tall diagram. The train follows the reader down the line, with the weight of a train. */
function runDown(board: HTMLElement) {
  const train = board.querySelector<HTMLElement>(`.${styles.down}`)!;
  const cars = [...train.children] as HTMLElement[];
  const rest = cars.map((car) => car.style.transform);
  const second = board.querySelector(`.${styles.below}`)!;
  const entries = [...board.querySelectorAll<HTMLElement>(`.${styles.entry}`)];
  const bars = [...board.querySelectorAll<HTMLElement>("[data-bar]")];

  // Distances are from the first station. The train waits just above it.
  const START = -16;
  let marks = measure();
  let y = START;
  let speed = 0;
  let furthest = START;
  let moving = false;
  let stop = () => {};

  function measure() {
    const origin = train.getBoundingClientRect().top;
    const span = (element: Element) => {
      const { top, bottom } = element.getBoundingClientRect();
      return { top: top - origin, bottom: bottom - origin };
    };
    return {
      second: span(second).top,
      stations: entries.map((entry) => span(entry.querySelector(`.${styles.rail}`)!).top),
      bars: bars.map((bar) => span(bar.parentElement!)),
      end: span(bars[bars.length - 1].parentElement!).bottom,
    };
  }

  function draw() {
    cars.forEach((car, i) => {
      const middle = y - 44 * i - 20;
      car.style.transform = `translateY(${middle.toFixed(2)}px) rotate(90deg)`;
      car.classList.toggle(styles.work, middle > marks.second);
      car.classList.toggle(styles.study, middle <= marks.second);
    });
    furthest = Math.max(furthest, y);
    bars.forEach((bar, i) => {
      bar.style.transform = `scaleY(${filled(furthest, marks.bars[i].top, marks.bars[i].bottom)})`;
    });
    entries.forEach((entry, i) => close(entry, furthest < marks.stations[i]));
  }

  function step(seconds: number) {
    const origin = train.getBoundingClientRect().top;
    const below = Math.max(0, board.getBoundingClientRect().bottom - innerHeight);
    // It keeps two thirds down the screen, then runs ahead to arrive as the end of the line comes into view.
    // It never backs up: scrolling back leaves it where it got to.
    const target = clamp(Math.max(innerHeight * 0.62 - origin, marks.end - 2 * below, furthest), START, marks.end);
    for (let i = 0; i < 4; i++) {
      const pull = clamp((target - y) * 26 - speed * 10.2, -5200, 5200);
      speed += (pull * seconds) / 4;
      y += (speed * seconds) / 4;
    }
    moving = Math.abs(target - y) > 0.3 || Math.abs(speed) > 2;
    if (!moving) speed = 0;
    draw();
    return moving;
  }

  function look() {
    if (board.getBoundingClientRect().top >= innerHeight) {
      // All of it is below the screen: the train returns to the start, unseen.
      stop();
      moving = false;
      speed = 0;
      y = furthest = START;
      return draw();
    }
    if (moving) return;
    moving = true;
    stop = animate(step);
  }

  draw();
  look();
  const unwatch = watch(board, look);
  const resized = new ResizeObserver(() => {
    marks = measure();
    draw();
    look();
  });
  resized.observe(board);
  return () => {
    stop();
    resized.disconnect();
    unwatch();
    cars.forEach((car, i) => {
      car.style.transform = rest[i];
      car.classList.remove(styles.work);
      car.classList.add(styles.study);
    });
    bars.forEach((bar) => bar.style.removeProperty("transform"));
    entries.forEach((entry) => close(entry, false));
  };
}
