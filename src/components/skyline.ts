import { skylines, type Living } from "@/data/skylines";
import { calm, still } from "@/lib/motion";
import { isNight } from "@/lib/night";
import { within } from "@/lib/wait";
import { fall } from "./evening";
import { flap } from "./flaps";
import { fetchPicture, fix, picture, url } from "./pictures";
import styles from "./skyline.module.css";

/** Rows of tiles on the board, and milliseconds a tile takes behind a train and after a press. */
const ROWS = 3;
const EACH = { train: 380, press: 300 };
/** Milliseconds between a tile and the one above it. */
const LATER = 55;
/** Milliseconds a column takes, until its last tile has landed. */
const long = (each: number) => (ROWS - 1) * LATER + each * 1.5;
/** Milliseconds the board takes from one end to the other after a press. */
const SWEEP = 420;
/** The drift, in units of a drawing: so far in a minute. In the 16 seconds of a stay the best part passes the middle: 62 in skyline.module.css. */
const DRIFT = 468;
/** Cities before the one in view, in one row. Together with two behind it they fill the widest window at every place of the sky's edge. */
const BEFORE = 3;
/** Milliseconds the sky waits for the city when the page has changed between day and night. */
const PATIENCE = 1500;

export const wrap = (n: number) => (n + skylines.length) % skylines.length;

/** Something that lives in the city, at rest. All in parts of the drawing, so that it follows the size of the window. */
function being({ file, box, window: hole, behind }: Living) {
  const [x, y, width, height] = hole ?? box;
  const part = (value: number, of: number) => `${+((value / of) * 100).toFixed(4)}%`;
  const at = (left: number, top: number, w: number, h: number, [wide, high]: number[]) =>
    `left:${part(left, wide)};top:${part(top, high)};width:${part(w, wide)};height:${part(h, high)}`;
  return `<div class="${styles.live}" data-living="${file}"${hole ? " data-cut" : ""}${behind ? " data-behind" : ""} style="${at(x, y, width, height, [1600, 480])}"><div style="${at(box[0] - x, box[1] - y, box[2], box[3], [width, height])}">${picture(`live/${file}`)}</div></div>`;
}

/** The picture on both sides of a city. A city beside itself may have only its whole picture. */
const sideOf = (n: number, beside: number, plain: boolean) => skylines[beside][plain && beside === n ? "file" : "still"];

/** One city with `beside` on both sides, as text: the page is built with the first one. `plain` leaves out what lives there. */
export function rowOf(n: number, beside = wrap(n + 1), plain = false) {
  const { file, still: rest, middle, living } = skylines[n];
  const here = plain ? [] : living;
  const neighbour = `<div>${picture(sideOf(n, beside, plain))}</div>`;
  const city = `<div data-here>${here.filter(({ behind }) => behind).map(being).join("")}${picture(plain ? file : rest)}${here.filter(({ behind }) => !behind).map(being).join("")}</div>`;
  return `<div class="${styles.part}"><div class="${styles.row}" data-row="${file}" style="--middle:${middle}">${neighbour.repeat(BEFORE)}${city}${neighbour.repeat(2)}</div></div>`;
}

/** Tells how many milliseconds pass until a train reaches x on the screen. Null if none comes. */
type Passes = (x: number) => number | null;

/** How a city stands there. */
interface Form {
  /** Which city stands on both sides of it. */
  beside: number;
  /** Its small thing did not come, so it shows its whole picture instead. */
  plain: boolean;
}

const alike = (one: Form, other: Form) => one.beside === other.beside && one.plain === other.plain;

/** A city asked for, and the train that brings it. */
interface Wish {
  n: number;
  passes?: Passes;
}

interface Side {
  n: number;
  form: Form;
  /** The time of day its pictures stay in, if not the page's. */
  fixed: boolean | null;
  part: HTMLElement;
  row: HTMLElement;
}

interface Places {
  /** Holds the row of cities. */
  city: HTMLElement;
  sky: HTMLElement;
  rail: HTMLElement;
  section: HTMLElement;
  /** Told of every city that comes to stand there. */
  onCity: (n: number, plain: boolean) => void;
}

/**
 * The skyline of the first screen: one city, which turns over to the next like the board in a station, drifts slowly, and has one small thing
 * that lives in it. Everything moves with transform and opacity. `step` runs it, and nothing runs while the page rests somewhere else.
 */
export function skyline({ city, sky, rail, section, onCity }: Places) {
  let now = 0;
  /** The city asked for last. It comes as soon as the board is free. */
  let wish: Wish = { n: 0 };
  /** The time of day of the pictures in the scene. It can be behind the page, or ahead of it. */
  let night = isNight();
  /** The board turns. `done` tells whoever waits for the end of it. */
  let wave: { from: Side; to: Side; done: () => void } | null = null;
  let evening: ReturnType<typeof fall> | null = null;
  let seen = true;
  let busy = false;
  let gone = false;
  let form: Form = { beside: 1, plain: false };
  /** The city in view stays in this time of day, as its pictures of the other one did not come. */
  let fixed: boolean | null = null;
  /** Ends when the board is free. */
  let work: Promise<void> = Promise.resolve();
  /** Something else is wanted now, so nobody has to wait for the pictures of before. */
  let nudge = () => {};
  let search: { from: number; dark: boolean; found: Promise<number | null> } | null = null;

  const quiet = () => calm() || still();
  const row = () => city.querySelector<HTMLElement>(`.${styles.row}`)!;
  const hold = (time: "day" | "night" | null) => [sky, rail].forEach((el) => (time ? (el.dataset.show = time) : delete el.dataset.show));

  /** Fetches what a city needs to stand there: its own pictures and one for both sides. Null if it can't be shown without a hole. */
  async function prepare(n: number, dark = night): Promise<Form | null> {
    const { file, still: rest, living } = skylines[n];
    const next = wrap(n + 1);
    const [whole, base, side, ...small] = await Promise.all([file, rest, skylines[next].still, ...living.map((it) => `live/${it.file}`)].map((name) => fetchPicture(url(name, dark))));
    // Any two drawings join, so the city itself can stand beside itself.
    return whole ? { beside: side ? next : n, plain: small.includes(false) || !base } : null;
  }

  /** The next city of the visit that can be shown. Null if there is none, or another one is wanted meanwhile. */
  function next() {
    if (search?.from === wish.n && search.dark === night) return search.found;
    const [from, dark] = [wish.n, night];
    const look = async () => {
      for (let by = 1; by < skylines.length && wish.n === from && night === dark && !gone; by++) {
        if (await prepare(wrap(from + by), dark)) return wrap(from + by);
      }
      if (search?.from === from && search.dark === dark) search = null;
      return null;
    };
    const mine = { from, dark, found: look() };
    return (search = mine).found;
  }

  /** The row begins to live: it drifts, and its small thing starts its round from where the tiles showed it. */
  function wake() {
    if (quiet()) return;
    const el = row();
    el.animate({ transform: ["none", `translateX(calc(var(--unit) * -${DRIFT}))`] }, { duration: 60000, fill: "forwards" });
    for (const { file, box, seconds, path, ease } of skylines[now].living) {
      const it = el.querySelector(`[data-living="${file}"] > div`);
      if (!it || !seconds) continue;
      const frames = path
        ? path.map(([offset, x, y]) => ({ offset, easing: ease, transform: `translate(${(x / box[2]) * 100}%, ${(y / box[3]) * 100}%)` }))
        : { transform: ["rotate(0)", "rotate(-1turn)"] };
      it.animate(frames, { duration: seconds * 1000, iterations: Infinity });
    }
    if (!seen) rest();
  }
  const rest = () => row().getAnimations({ subtree: true }).forEach((move) => move.pause());

  /** Shows city `now` at once and leaves nothing half way. */
  function settle() {
    const ended = wave;
    wave = null;
    city.innerHTML = rowOf(now, form.beside, form.plain);
    if (fixed !== null) fix(row(), fixed);
    wake();
    ended?.done();
  }

  /** The board turns faster, as another city waits. */
  const hurry = () =>
    city
      .getAnimations({ subtree: true })
      .filter(({ effect }) => effect!.getTiming().iterations === 1)
      .forEach((move) => move.updatePlaybackRate(2.5));

  /** One column of tiles that turns from one city to the other. It shows only while it turns. */
  function column(left: number, width: number, begin: number, each: number, total: number, faces: (Pick<Side, "n" | "form" | "fixed"> & { cells: { left: number; width: number }[] })[]) {
    const { clientHeight: height } = city;
    const tall = height / ROWS;
    const el = document.createElement("div");
    el.className = styles.column;
    el.style.cssText = `left:${left}px;width:${width}px`;
    // In the page first: a pseudo-element, the light on a tile, moves only there.
    city.append(el);
    for (let r = 0; r < ROWS; r++) {
      const tile = document.createElement("div");
      tile.className = styles.tile;
      tile.style.cssText = `top:${r * tall}px;height:${tall}px`;
      el.append(tile);
      const dress = faces.map(({ n, form, fixed, cells }) => (half: HTMLElement, low: boolean) => {
        half.innerHTML = cells
          .map((cell, k) => [cell, k === BEFORE ? skylines[n].file : sideOf(n, form.beside, form.plain)] as const)
          .filter(([cell]) => cell.left < left + width && cell.left + cell.width > left)
          .map(([cell, name]) => picture(name, `left:${cell.left - left}px;top:${-r * tall - (low ? tall / 2 : 0)}px;width:${cell.width}px;height:${height}px`))
          .join("");
        if (fixed !== null) fix(half, fixed);
      });
      flap(tile, dress, { height: tall, each, delay: begin + (ROWS - 1 - r) * LATER, light: night ? 0.13 : 0.22 });
    }
    const [from, to] = [begin, begin + long(each)].map((time) => time / total);
    el.animate(
      [
        { opacity: 0, offset: 0, easing: "step-end" },
        { opacity: 1, offset: from, easing: "step-end" },
        { opacity: 0, offset: to },
        { opacity: 0, offset: 1 },
      ],
      { duration: total, fill: "both" },
    );
  }

  /** Turns the board over to a city. Settles when the last tile has landed. All of it is planned here, and the browser plays it without the page. */
  function turn({ n, passes }: Wish, to: Form) {
    const old = { n: now, form, fixed, part: city.firstElementChild as HTMLElement, row: row() };
    now = n;
    form = to;
    fixed = null;
    onCity(n, !seen || quiet());
    if (!seen || quiet()) return settle();
    // The drift ends where it is.
    const drifted = new DOMMatrix(getComputedStyle(old.row).transform).e;
    old.row.getAnimations()[0]?.cancel();
    old.row.style.transform = `translateX(${drifted}px)`;
    old.part.insertAdjacentHTML("beforebegin", rowOf(n, form.beside, form.plain));
    const part = city.firstElementChild as HTMLElement;
    const next = { n, form, fixed, part, row: part.firstElementChild as HTMLElement };
    const box = city.getBoundingClientRect();
    const faces = [old, next].map((side) => ({
      ...side,
      cells: [...side.row.children].map((cell) => {
        const { left, width } = cell.getBoundingClientRect();
        return { left: left - box.left, width };
      }),
    }));
    // Only what the sky's edge leaves in view turns. If it is pulled open meanwhile, the new city is there already.
    const view = sky.getBoundingClientRect();
    const [first, last] = [Math.max(view.left, 0) - box.left, view.right - box.left];
    const count = Math.min(12, Math.max(4, Math.round((last - first) / (box.height / ROWS / 1.5))));
    const width = (last - first) / count;
    const led = passes?.(0) != null;
    const each = led ? EACH.train : EACH.press;
    // A column turns once the front of the train is a little way past its beginning.
    const steps = Array.from({ length: count }, (_, i) => ({ left: first + i * width, begin: led ? passes!(box.left + first + i * width + 24)! : (i / count) * SWEEP }));
    const total = steps[count - 1].begin + long(each);
    /** The new city shows up to where the tiles have come, and the old one from there. The tiles cover the seam. */
    const slide = (el: HTMLElement, by: (x: number) => number) =>
      el.animate(
        [{ transform: `translateX(${by(first)}px)`, offset: 0, easing: "step-end" }, ...steps.map(({ left, begin }) => ({ transform: `translateX(${by(left + width)}px)`, offset: begin / total, easing: "step-end" })), { transform: `translateX(${by(last)}px)`, offset: 1 }],
        { duration: total, fill: "both" },
      );
    return new Promise<void>((done) => {
      wave = { from: old, to: next, done };
      const mine = wave;
      const wide = box.width * 2;
      old.part.dataset.cut = part.dataset.cut = "";
      const main = slide(part, (x) => x - wide);
      slide(next.row, (x) => wide - x);
      slide(old.part, (x) => x);
      slide(old.row, (x) => drifted - x);
      for (const { left, begin } of steps) column(left, width, begin, each, total, faces);
      main.onfinish = () => mine === wave && finish();
    });
  }

  function finish() {
    const { from, to, done } = wave!;
    wave = null;
    for (const el of [...city.children]) if (el !== to.part) el.remove();
    delete to.part.dataset.cut;
    [to.part, to.row].forEach((el) => el.getAnimations().forEach((move) => move.cancel()));
    from.row.getAnimations({ subtree: true }).forEach((move) => move.cancel());
    wake();
    done();
  }

  /** Brings the city that is wanted, one turn after another, and always ends at the last one asked for. */
  async function pump() {
    busy = true;
    while (wish.n !== now && !gone) {
      const mine = wish;
      const dark = night;
      const stale = () => gone || wish !== mine || dark !== night;
      const to = await Promise.race([prepare(mine.n, dark), new Promise<null>((done) => (nudge = () => done(null)))]);
      if (stale()) continue;
      if (!to) {
        // Without its picture a city can't come, so the old one stays.
        wish = { n: now };
        onCity(now, true);
        break;
      }
      if (evening) await evening.hurry();
      if (!stale()) await turn(mine, to);
    }
    busy = false;
  }

  /**
   * The page has changed between day and night. The scene follows once it has the pictures. If they fail or take too long, the sky and the land
   * go ahead and the city in view keeps the pictures it has, until they come or the next city does: the sky is never empty.
   */
  async function follow(): Promise<void> {
    if (evening || gone) return;
    const dark = isNight();
    if (dark === night) return hold(null);
    hold(night ? "night" : "day");
    const shown = wave ? [now, wave.from.n] : [now];
    const ask = Promise.all(shown.map((n) => prepare(n, dark)));
    const forms = await within(PATIENCE, ask);
    if (gone || evening || isNight() !== dark || dark === night) return;
    // Another city may have come while these were on their way.
    if (!shown.includes(now)) return follow();
    const was = fixed ?? night;
    night = dark;
    nudge();
    if (wave && !(forms?.[0] && forms[1] && alike(forms[1], wave.from.form))) {
      settle();
      onCity(now, true);
    }
    const mine = forms?.[shown.indexOf(now)];
    if (mine) wear(mine);
    else {
      fixed = was;
      fix(row(), was);
      const n = now;
      void ask.then((late) => {
        const come = late[shown.indexOf(n)];
        if (come && !gone && !evening && !wave && now === n && night === dark && fixed === was) wear(come);
      });
    }
    hold(null);
  }

  /** The city in view has all it needs for the time of day of the scene. What lives there, or stands beside it, can be another than before. */
  function wear(to: Form) {
    const same = alike(to, form);
    form = to;
    if (fixed !== null) fix(wave?.to.row ?? row(), null);
    fixed = null;
    if (!same) {
      settle();
      onCity(now, true);
    }
  }

  return {
    follow,
    next,
    /** The first city is in the page already. It begins to live, and takes another form if something of it is missing. */
    begin() {
      wake();
      const dark = night;
      void prepare(0).then((to) => to && !gone && !evening && !wave && now === 0 && night === dark && fixed === null && wear(to));
    },
    /** The city that stands there, or comes with the tiles that turn. */
    here: () => now,
    /** Settles when the board is free, with nothing. */
    arrived: () => work.then(() => null),
    /** Nothing turns and no evening falls. */
    free: () => !busy && !evening,
    /** Turns to a city, by itself or behind a train that comes in. */
    show(n: number, passes?: Passes) {
      wish = { n, passes };
      nudge();
      if (wave && n !== now) hurry();
      if (!busy) work = pump();
    },
    /** Called with every frame. */
    step: () => evening?.step(),
    /** Lets evening fall, or morning come, on the city in view. False if it can't now, and then the page changes at once. */
    fall(dark: boolean, page: (night: boolean) => void) {
      if (evening) {
        evening.go(dark);
        return true;
      }
      if (quiet() || !seen || wave || dark === night || fixed !== null) return false;
      evening = fall({ dark, city: skylines[now], beside: sideOf(now, form.beside, form.plain), row: row(), sky, rail, section, page, hold });
      void evening.done.then((is) => {
        evening = null;
        if (night !== is) {
          night = is;
          nudge();
        }
        void follow();
      });
      return true;
    },
    /** Off the screen, in a hidden tab and under the game nothing moves, and what was half way is done. */
    see(on: boolean) {
      if (seen === on) return;
      seen = on;
      if (on) return row().getAnimations({ subtree: true }).forEach((move) => move.play());
      evening?.end();
      const turned = wave !== null;
      if (turned) settle();
      else rest();
      // The letters rest too. A city that is still awaited keeps its station.
      if (turned || !busy) onCity(now, true);
    },
    settle() {
      evening?.end();
      if (!wave) return;
      settle();
      onCity(now, true);
    },
    wake,
    stop() {
      gone = true;
      nudge();
      evening?.end();
      if (wave) settle();
      hold(null);
      row().getAnimations({ subtree: true }).forEach((move) => move.cancel());
    },
  };
}
