import type { Entry } from "@/data/experience";
import { tada } from "@/lib/tada";
import { CAR, clamp, COUPLED, filled, lay, type Line, NEXT, parked, PITCH, type Plan, RAIL, stand, THROUGH, WIDTH, WORK, YARD } from "./timeline-plan";
import styles from "./timeline.module.css";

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

/** The entry answers the train: its crest hops and its station swells. */
function answer(entry: HTMLElement, stop?: HTMLElement, hops = true) {
  const easing = "cubic-bezier(0.3, 0, 0.3, 1)";
  if (hops) entry.querySelectorAll<HTMLElement>(`.${styles.marks} > img`).forEach((mark, i) => {
    mark.animate({ translate: ["0", "0 -12px", "0 0", "0 -4px", "0"] }, { duration: 640, delay: i * 80, easing });
  });
  stop?.animate({ scale: [1, 1.6, 0.9, 1] }, { duration: 560, easing });
}

/**
 * Hands on the wide diagram, once the trains stand still. A train can be tugged and rolls back.
 * The line is longer than the window. It can be pulled along, and on past today to the next stop.
 * A click on the line sends a train there.
 */
function handle(board: HTMLElement, drawing: Plan, end: Record<Line, number>, ready: () => boolean, place: (study: number, work: number) => Record<Line, number>) {
  const { tracks, runs } = drawing;
  const sheet = board.querySelector<HTMLElement>(`.${styles.plan}`)!;
  const zone = board.querySelector<HTMLElement>(`.${styles.tracks}`)!;
  const ahead = zone.querySelector<SVGElement>(`.${styles.ahead}`)!;
  const middle = (COUPLED - PITCH + CAR) / 2;
  const least = { study: tracks.study.reach(drawing.studyStart), work: tracks.work.reach(drawing.workStart) };

  /** Pulled freely at first, then harder and harder, never past `limit`. */
  const rubber = (by: number, limit: number) => limit * Math.tanh(by / limit);
  const spring = (at: number) => ({ at, speed: 0, home: at, tug: 0 });
  const trains = { study: spring(end.study), work: spring(end.work) };
  /** How far the sheet is moved, in units. At `least.sheet` its right end is in the window. */
  const sheetPull = spring(0);
  let trip: { line: Line; from: number; to: number; time: number; lasts: number; done: () => void } | undefined;
  let held: { id: number; x: number; y: number; line?: Line; moved: boolean; target: Element } | undefined;
  let grabbed = 0;
  let dragged = false;
  let running = false;
  let stop = () => {};

  let width = 1;
  let furthest = 0;
  /** Past today, as far as the next stop. */
  let last = 0;
  const next = [...board.querySelectorAll<HTMLElement>("[data-next]")];
  let surprised = false;
  const units = (pixels: number) => (pixels / width) * WIDTH;
  function size() {
    width = zone.clientWidth;
    const { paddingLeft, paddingRight } = getComputedStyle(board);
    furthest = Math.min(0, units(board.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)) - WIDTH);
    last = furthest - 250;
  }
  size();
  /** Free between the ends, stiff beyond them. */
  const bound = (at: number) =>
    at > 0 ? rubber(at, 40) : at < last ? last + rubber(at - last, 80) : at;

  function follow(part: ReturnType<typeof spring>, target: number, seconds: number, tight: boolean) {
    for (let i = 0; i < 4; i++) {
      part.speed += (((target - part.at) * (tight ? 420 : 150) - part.speed * (tight ? 36 : 12)) * seconds) / 4;
      part.at += (part.speed * seconds) / 4;
    }
    const still = !tight && Math.abs(target - part.at) < 0.05 && Math.abs(part.speed) < 0.5;
    if (still) Object.assign(part, { at: target, speed: 0 });
    return still;
  }

  function draw() {
    const pulled = (sheetPull.at * width) / WIDTH;
    const beyond = Math.max(0, furthest - sheetPull.at);
    sheet.style.translate = `${pulled.toFixed(2)}px 0`;
    sheet.style.setProperty("--stay", `${(-pulled).toFixed(2)}px`);
    ahead.style.opacity = String(clamp(beyond / 30));
    sheet.style.setProperty("--clear", clamp(1 - beyond / 60).toFixed(2));
    // The work train runs on into the years ahead as they come into view.
    const front = place(trains.study.at, trains.work.at + beyond * 0.88).work;
    const arrived = front >= NEXT.at;
    next.forEach((part) => close(part, !arrived));
    if (arrived && !surprised) tada(next[0], "");
    surprised ||= arrived;
  }

  function step(seconds: number) {
    if (trip) {
      trip.time += seconds;
      trains[trip.line].home = trip.from + (trip.to - trip.from) * ride(trip.time / trip.lasts, 0.4, 0.5);
      if (trip.time >= trip.lasts) {
        trip.done();
        trip = undefined;
      }
    }
    const still = [
      ...(["study", "work"] as const).map((line) => follow(trains[line], trains[line].home + trains[line].tug, seconds, held?.line === line)),
      follow(sheetPull, held?.moved && !held.line ? sheetPull.tug : sheetPull.home, seconds, Boolean(held?.moved && !held.line)),
    ];
    draw();
    running = Boolean(trip) || Boolean(held) || still.includes(false);
    return running;
  }

  function wake() {
    if (running) return;
    running = true;
    stop();
    stop = animate(step);
  }

  function send(line: Line, x: number, entry: Entry, from: number, answered = false) {
    const to = clamp(tracks[line].reach(x) + middle, least[line], end[line]);
    const start = trains[line].home;
    const item = [...board.querySelectorAll<HTMLElement>(`.${styles.entry}`)].find((li) => li.querySelector("h3")!.textContent === entry.title)!;
    const station = [...zone.querySelectorAll<HTMLElement>(`.${styles.stop}`)].find((mark) => Number(mark.dataset.at) === from);
    // Bring the place into the window first, clear of its edges.
    const view = WIDTH + furthest;
    sheetPull.home = clamp(clamp(sheetPull.home, 60 - x, view - 160 - x), furthest, 0);
    const lasts = 0.35 + Math.sqrt(Math.abs(to - start)) * 0.05;
    // A crest that has just hopped doesn't hop again when the train was already there.
    const done = () => answer(item, station, !answered || lasts > 0.8);
    trip = { line, from: start, to, time: 0, lasts, done };
    wake();
  }

  /** A crest hops at once, whatever the trains are doing. */
  function onClick(event: MouseEvent) {
    const crest = (event.target as Element).closest(`.${styles.marks}`);
    if (crest && !dragged) answer(crest.closest<HTMLElement>(`.${styles.entry}`)!);
  }

  function onDown(event: PointerEvent) {
    dragged = false;
    const target = event.target as Element;
    if (!ready() || held || event.button !== 0 || target.closest("a")) return;
    const { top, bottom } = zone.getBoundingClientRect();
    const crest = target.closest(`.${styles.marks}`);
    if (!crest && (event.clientY < top || event.clientY > bottom)) return;
    if (event.pointerType === "mouse") event.preventDefault();
    const line = target.closest<HTMLElement>("[data-car]")?.dataset.car as Line | undefined;
    grabbed = sheetPull.at;
    held = { id: event.pointerId, x: event.clientX, y: event.clientY, line, moved: false, target };
  }

  function onMove(event: PointerEvent) {
    if (!held || event.pointerId !== held.id) return;
    const by = event.clientX - held.x;
    if (!held.moved && Math.abs(by) < 5) return;
    if (!held.moved) {
      held.moved = true;
      board.dataset.held = "";
      if (held.line && trip?.line === held.line) {
        trip = undefined;
        trains[held.line].home = trains[held.line].at;
      }
    }
    if (held.line) trains[held.line].tug = rubber(units(by), 60);
    else sheetPull.tug = bound(grabbed + units(by));
    wake();
  }

  function onUp(event: PointerEvent) {
    if (!held || event.pointerId !== held.id) return;
    const { moved, line, target } = held;
    held = undefined;
    delete board.dataset.held;
    trains.study.tug = trains.work.tug = 0;
    // Let go in motion, it glides on a little.
    if (moved && !line) sheetPull.home = clamp(sheetPull.at + sheetPull.speed * 0.25, last, 0);
    dragged = moved;
    if (moved) return wake();
    if (event.type === "pointercancel") return;
    if (line) {
      trains[line].speed += 190;
      return wake();
    }
    const item = target.closest(`.${styles.marks}`)?.closest(`.${styles.entry}`);
    if (item) {
      const run = runs.find(({ entry }) => entry.title === item.querySelector("h3")!.textContent)!;
      return send(run.line, run.from, run.entry, run.from, true);
    }
    const box = zone.getBoundingClientRect();
    const x = units(event.clientX - box.left);
    const y = units(event.clientY - box.top);
    if (x > drawing.workEnd + 12 && Math.abs(y - WORK) < 14) {
      sheetPull.home = last;
      return wake();
    }
    const far = (run: Plan["runs"][number]) => Math.max(run.from - x, x - run.to, 0) + Math.abs(run.y - y) * 3;
    const run = runs.reduce((best, other) => (far(other) < far(best) ? other : best));
    send(run.line, clamp(x, run.from, run.to), run.entry, run.from);
  }

  // Two fingers sideways on a trackpad.
  function onWheel(event: WheelEvent) {
    if (!ready() || event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    event.preventDefault();
    sheetPull.home = clamp(sheetPull.home - units(event.deltaX), last, 0);
    wake();
  }

  /** A link reached with the Tab key comes into the window. */
  function onFocus(event: FocusEvent) {
    const item = (event.target as Element).closest<HTMLElement>(`.${styles.entry}`);
    if (!ready() || held || !item || !(event.target as Element).matches(":focus-visible")) return;
    const x = Number(item.dataset.at);
    sheetPull.home = "next" in item.dataset ? last : clamp(clamp(sheetPull.home, 60 - x, WIDTH + furthest - 260 - x), furthest, 0);
    wake();
  }

  function onSize() {
    const atEnd = sheetPull.home <= furthest + 1;
    size();
    sheetPull.home = atEnd ? furthest : clamp(sheetPull.home, furthest, 0);
    if (!ready()) return;
    wake();
  }

  board.addEventListener("click", onClick);
  board.addEventListener("pointerdown", onDown);
  board.addEventListener("wheel", onWheel, { passive: false });
  board.addEventListener("focusin", onFocus);
  addEventListener("resize", onSize);
  addEventListener("pointermove", onMove);
  addEventListener("pointerup", onUp);
  addEventListener("pointercancel", onUp);
  /** Still, with the sheet moved along by a part of its way, from 0 to 1. */
  function rest(part: number) {
    stop();
    running = false;
    trip = held = undefined;
    delete board.dataset.held;
    Object.assign(trains.study, spring(end.study));
    Object.assign(trains.work, spring(end.work));
    Object.assign(sheetPull, spring(furthest * part));
    draw();
  }
  return {
    rest,
    remove() {
      rest(0);
      sheet.style.translate = "";
      sheet.style.removeProperty("--stay");
      sheet.style.removeProperty("--clear");
      board.removeEventListener("click", onClick);
      board.removeEventListener("pointerdown", onDown);
      board.removeEventListener("wheel", onWheel);
      board.removeEventListener("focusin", onFocus);
      removeEventListener("resize", onSize);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", onUp);
      removeEventListener("pointercancel", onUp);
    },
  };
}

/** The wide diagram. One pass: both trains leave coupled, part before the junction, and run to today. */
export function runAcross(board: HTMLElement, drawing: Plan) {
  const { tracks, junction } = drawing;
  board.dataset.long = "";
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

  function place(study: number, work: number) {
    cars.study.forEach((car, i) => (car.style.transform = stand(tracks.study, study, i)));
    cars.work.forEach((car, i) => (car.style.transform = stand(tracks.work, work, i)));
    // The solid colour ends at the front of the train, also when it backs up.
    const x = { study: tracks.study.at(study)[0], work: tracks.work.at(work)[0] };
    for (const fill of fills) {
      const { run, from, to } = fill.dataset;
      fill.style.transform = `scaleX(${filled(x[run as Line], Number(from), Number(to))})`;
    }
    return x;
  }

  function pose(study: number, work: number) {
    const x = place(study, work);
    for (const station of stations) close(station, x[station.dataset.line as Line] < Number(station.dataset.at));
  }

  function poseAt(time: number) {
    // The window follows the trains along the line.
    hands.rest(ride((time - 0.5) / 4.1, 0.4, 0.5));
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
  const hands = handle(board, drawing, end, () => state === "done", place);
  function look(event?: Event) {
    const { top, bottom, height } = zone.getBoundingClientRect();
    if (state !== "waiting" && event?.type === "scroll" && board.getBoundingClientRect().top >= innerHeight) {
      // All of it is back below the screen: the trains return to the start, unseen.
      stop();
      state = "waiting";
      poseAt(0);
    } else if (state !== "done" && bottom < 0) {
      stop();
      state = "done";
      hands.rest(1);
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
    hands.remove();
    delete board.dataset.long;
    unwatch();
    pose(end.study, end.work);
  };
}

/** The tall diagram. The train follows the reader down the line, with the weight of a train, and changes sides in the yard. */
export function runDown(board: HTMLElement) {
  const train = board.querySelector<HTMLElement>(`.${styles.down}`)!;
  const cars = [...train.children] as HTMLElement[];
  const rest = cars.map((car) => car.style.transform);
  const yard = board.querySelector<HTMLElement>(`.${styles.yard}`)!;
  const entries = [...board.querySelectorAll<HTMLElement>(`.${styles.entry}`)];
  const bars = [...board.querySelectorAll<HTMLElement>("[data-bar]")];

  // Distances are from the first station. The train waits just above it.
  const START = -16;
  /** Where its track begins, well above the last car. */
  const FAR_UP = -400;
  let marks = measure();
  let y = START;
  let speed = 0;
  let moving = false;
  let stop = () => {};

  function measure() {
    const origin = train.getBoundingClientRect().top;
    const span = (element: Element) => {
      const { top, bottom } = element.getBoundingClientRect();
      return { top: top - origin, bottom: bottom - origin };
    };
    // Down the left, across the yard, down the right. x is from the left rail.
    const { top, bottom } = span(yard);
    const across = yard.clientWidth - 2 * RAIL;
    const over = top + YARD[THROUGH];
    const track = lay([[0, FAR_UP], [0, over, 33], [across, over, 33], [across, bottom + 100]]);
    return {
      top,
      bottom,
      across,
      track,
      /** How much longer the way through the yard is than the yard is high. */
      detour: track.length - (bottom + 100 - FAR_UP),
      stations: entries.map((entry) => span(entry.querySelector(`.${styles.rail}`)!).top),
      bars: bars.map((bar) => span(bar.parentElement!)),
      end: span(bars[bars.length - 1].parentElement!).bottom,
    };
  }

  /** The distance along the track for a distance down the page. Outside the yard they run in step. */
  function along(down: number) {
    const t = clamp((down - marks.top) / (marks.bottom - marks.top));
    return down - FAR_UP + marks.detour * t * t * (3 - 2 * t);
  }

  function draw() {
    const nose = along(y);
    cars.forEach((car, i) => {
      const middle = nose - 44 * i - 20;
      const front = marks.track.at(middle + 14);
      const rear = marks.track.at(middle - 14);
      const x = (front[0] + rear[0]) / 2;
      const turn = Math.atan2(front[1] - rear[1], front[0] - rear[0]);
      car.style.transform = `translate(${x.toFixed(2)}px, ${((front[1] + rear[1]) / 2).toFixed(2)}px) rotate(${turn.toFixed(4)}rad)`;
      car.classList.toggle(styles.work, x > marks.across / 2);
      car.classList.toggle(styles.study, x <= marks.across / 2);
    });
    bars.forEach((bar, i) => {
      bar.style.transform = `scaleY(${filled(y, marks.bars[i].top, marks.bars[i].bottom)})`;
    });
    entries.forEach((entry, i) => close(entry, y < marks.stations[i]));
  }

  function step(seconds: number) {
    const origin = train.getBoundingClientRect().top;
    const below = Math.max(0, board.getBoundingClientRect().bottom - document.documentElement.clientHeight);
    // The height without a phone's address bar, which comes and goes and would shake the train.
    // It keeps two thirds down the screen, then runs ahead to arrive as the end of the line comes into view.
    // Scrolling back takes it back the same way.
    const target = clamp(Math.max(document.documentElement.clientHeight * 0.62 - origin, marks.end - 2 * below), START, marks.end);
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
      y = START;
      return draw();
    }
    if (moving) return;
    moving = true;
    stop = animate(step);
  }

  // A tap on the train makes it start, and a tap on a crest makes it hop.
  function onTap(event: MouseEvent) {
    const target = event.target as Element;
    const crest = target.closest(`.${styles.marks}`);
    if (crest) answer(crest.closest<HTMLElement>(`.${styles.entry}`)!);
    if (!target.closest(`.${styles.down}`)) return;
    speed -= 520;
    if (moving) return;
    moving = true;
    stop = animate(step);
  }

  draw();
  look();
  board.addEventListener("click", onTap);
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
    board.removeEventListener("click", onTap);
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
