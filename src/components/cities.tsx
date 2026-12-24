"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { isNight, onNight } from "@/lib/night";
import styles from "./cities.module.css";

/** Cities with a skyline to know them by, in the order the train passes them. A visit starts at Toronto. */
const cities = ["toronto", "mississauga", "hamilton", "chicago", "vancouver", "hongkong", "shanghai", "chongqing", "chengdu", "lanzhou"];
/** The first seven stand again at the end, as many as fill a wide and low window, so the row can start over unseen. */
const row = [...cities, ...cities.slice(0, 7)];
/** Where the n-th city stands in the row with a neighbour at both sides. The first ones follow each other, so that going on by one city is a short way. */
export const placeOf = (n: number) => {
  const city = n % cities.length;
  return city + cities.length + 1 < row.length ? city + cities.length : city;
};
const picture = (city: string, night: boolean) => `/art/skylines/${city}${night ? "-night" : ""}.svg`;

type Pictures = { pictures: HTMLImageElement[]; here: boolean; all: Promise<unknown> };

/** The pictures of each time of day, kept here so that the browser keeps them too, and whether all of them have come. */
const sets = new Map<boolean, Pictures>();

/** Settles once the picture is ready to be shown. Not every browser can decode an SVG ahead, so that alone is no failure. */
async function ready(image: HTMLImageElement) {
  await new Promise((done, fail) => Object.assign(image, { onload: done, onerror: fail }));
  await image.decode().catch(() => {});
}

/** Asks for the ten pictures of one time of day, once. If one fails, the next to ask tries again. */
function load(night: boolean) {
  const known = sets.get(night);
  if (known) return known;
  const pictures = cities.map((city) => Object.assign(new Image(), { src: picture(city, night) }));
  const set: Pictures = { pictures, here: false, all: Promise.all(pictures.map(ready)) };
  sets.set(night, set);
  set.all.then(
    () => (set.here = true),
    () => sets.delete(night),
  );
  return set;
}

/** Skylines drifting by behind a train, by day or at night. They stand still while off the screen. */
export function Cities() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    const seen = new IntersectionObserver(([entry]) => el.toggleAttribute("data-moving", entry.isIntersecting));
    seen.observe(el);
    let shown = isNight();
    load(shown);
    // The sky changes at once. The cities change when their pictures have come, and the old ones stay until then: the sky is never empty.
    const follow = () => {
      const night = isNight();
      const set = load(night);
      if (night === shown || set.here) {
        shown = night;
        return el.removeAttribute("data-show");
      }
      el.setAttribute("data-show", shown ? "night" : "day");
      set.all.then(follow, () => {}); // Without the new pictures the old ones simply stay.
    };
    const heard = onNight(follow);
    // The other time of day is fetched once the page has settled, so that the sun and moon change the cities at once.
    let timer = 0;
    const settle = () => (timer = window.setTimeout(() => load(!isNight()), 1500));
    if (document.readyState === "complete") settle();
    else window.addEventListener("load", settle, { once: true });
    return () => {
      seen.disconnect();
      heard();
      clearTimeout(timer);
      window.removeEventListener("load", settle);
    };
  }, []);

  return (
    <div ref={root} className={styles.cities} aria-hidden="true">
      <div>
        {row.map((city, i) => (
          <i key={i} style={{ "--day": `url(${picture(city, false)})`, "--night": `url(${picture(city, true)})` } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
