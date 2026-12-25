import type { Skyline } from "@/data/skylines";
import { within } from "@/lib/wait";
import { fetchPicture, layer, url } from "./pictures";
import styles from "./scene.module.css";

/** Milliseconds from the first movement of the sun to the last lamp. Morning takes half of it. All the times below are on this clock. */
const LONG = 4100;
/**
 * When the rest of the page changes: once the sun has gone and nothing else moves, as this is the one moment that takes the browser some work.
 * On a phone the sun stands on the paper, far from the city, so there the page answers at once.
 */
const PAGE = { beside: 1920, under: 0 };
/** The evening waits so long for its pictures. After that the page changes without it. */
const PATIENCE = 1500;

const SINK = "cubic-bezier(.5,0,.9,.6)";
const RISE = "cubic-bezier(.33,1,.68,1)";

interface Setting {
  /** What comes: night, or day. */
  dark: boolean;
  city: Skyline;
  /** The picture on both sides of the city. */
  beside: string;
  row: HTMLElement;
  sky: HTMLElement;
  rail: HTMLElement;
  section: HTMLElement;
  /** Changes the rest of the page. */
  page: (night: boolean, atOnce?: boolean) => void;
  /** Keeps the scene in one time of day, whatever the page says. */
  hold: (time: "day" | "night") => void;
}

/**
 * Evening falls on the city in view, or morning comes. The sun sinks behind the roofs, the sky and the land go dark, and then windows light in
 * two waves and the lamps last. The other time of day is laid over the one that shows, layer by layer, and only opacity and transform change.
 * All of it runs on one clock, so it can turn round half way. `done` says which time of day the scene shows in the end.
 */
export function fall({ dark, city, beside, row, sky, rail, section, page, hold }: Setting) {
  const long = dark ? LONG : LONG / 2;
  const turnAt = matchMedia("(min-width: 1024px)").matches ? PAGE.beside : PAGE.under;
  const moves: Animation[] = [];
  const layers: Element[] = [];
  let want = dark;
  /** What the page was told last. */
  let told = !dark;
  let over = false;
  let settle!: (night: boolean) => void;
  const done = new Promise<boolean>((resolve) => (settle = resolve));

  function tell(atOnce = false) {
    if (told === want) return;
    told = want;
    page(want, atOnce);
  }

  function finish() {
    if (over) return;
    over = true;
    const is = moves.length ? want : !dark;
    hold(is ? "night" : "day");
    tell(true);
    moves.forEach((move) => move.cancel());
    layers.forEach((el) => el.remove());
    delete section.dataset.evening;
    settle(is);
  }

  const pace = (rate: number) => moves.forEach((move) => move.updatePlaybackRate(rate));

  /** Styles at moments of the clock. Before the first and after the last they stay. */
  function play(el: Element, frames: [time: number, style: Keyframe][], easing = "ease-in-out") {
    const [first, last] = [frames[0], frames[frames.length - 1]];
    const all: typeof frames = [[0, first[1]], ...frames, [LONG, last[1]]];
    moves.push(
      el.animate(
        all.map(([time, style]) => ({ ...style, offset: time / LONG, easing })),
        { duration: long, fill: "both" },
      ),
    );
  }

  const appear = (el: Element, from: number, to: number) => play(el, [[from, { opacity: 0 }], [to, { opacity: 1 }]]);

  /** Lays a picture over another one, so that it comes in between two moments. */
  function lay(under: Element, name: string, from: number, to: number, time = dark) {
    under.insertAdjacentHTML("afterend", layer(url(name, time)));
    const el = under.nextElementSibling!;
    layers.push(el);
    appear(el, from, to);
    return el;
  }

  async function start() {
    const flat = [city.still, city.file, beside, ...city.living.map(({ file }) => `live/${file}`)].map((name) => url(name, dark));
    const parts = (dark ? ["dark", "w1", "w2", "mark"] : ["dark"]).map((part) => url(`${city.file}-${part}`));
    const came = await within(PATIENCE, Promise.all([...flat, ...parts].map(fetchPicture)));
    if (over) return;
    if (!came || came.includes(false) || want !== dark) return finish();

    const time = dark ? "night" : "day";
    hold(dark ? "day" : "night");
    section.dataset.evening = "";
    const far = `translateY(${section.clientHeight}px)`;
    const [sun, moon] = ["sun", "moon"].map((name) => sky.querySelector<SVGElement>(`[data-glyph=${name}]`)!);
    const [down, up] = dark ? [sun, moon] : [moon, sun];
    // The one on the button leans while it is pointed at.
    const leans = section.querySelector("[aria-pressed]:hover") ? "30deg" : "";
    sun.style.rotate = moon.style.rotate = leans;
    play(down, [[0, { transform: "none" }], [1900, { transform: far }]], SINK);
    play(up, [[2400, { transform: far }], [LONG, { transform: "none" }]], RISE);

    const [air, ground] = dark ? [500, 1900] : [700, 1900];
    // The city goes dark a little before the sky, as it does against the light.
    const [roofs, streets] = dark ? [300, 1500] : [air, ground];
    const dusk = document.createElement("i");
    dusk.className = styles.dusk;
    dusk.innerHTML = `<i class="${styles.stars}"></i>`;
    sky.querySelector(`.${styles.stars}`)!.after(dusk);
    const land = rail.querySelector(`.${styles.land}`)!;
    const newLand = land.cloneNode() as HTMLElement;
    land.after(newLand);
    for (const el of [dusk, newLand]) {
      el.dataset.show = time;
      layers.push(el);
      appear(el, air, ground);
    }

    for (const cell of row.children) {
      const base = cell.querySelector(":scope > i")!;
      if (!cell.hasAttribute("data-here")) {
        lay(base, beside, roofs, streets);
        continue;
      }
      for (const thing of cell.querySelectorAll<HTMLElement>("[data-living]")) lay(thing.querySelector("i")!, `live/${thing.dataset.living}`, roofs, streets);
      if (dark) {
        let top = lay(base, `${city.file}-dark`, roofs, streets, false);
        for (const [part, from, to] of [["w1", 2500, 2750], ["w2", 3000, 3250], ["mark", 3550, 4000]] as const) top = lay(top, `${city.file}-${part}`, from, to, false);
      } else lay(lay(base, `${city.file}-dark`, 0, 600, false), city.still, air, ground);
    }
    moves[0].onfinish = finish;
  }

  void start();
  return {
    done,
    /** Called with every frame. */
    step() {
      if (moves.length && want === dark && Number(moves[0].currentTime) / long >= turnAt / LONG) tell();
    },
    /** The sun or moon is pressed again half way: it turns round, or goes on after all. */
    go(night: boolean) {
      want = night;
      pace(want === dark ? 1 : -2);
      if (want !== dark) tell();
    },
    /** Something else is waiting. */
    hurry() {
      if (moves.length) pace(want === dark ? 5 : -5);
      else finish();
      return done;
    },
    end: finish,
  };
}
