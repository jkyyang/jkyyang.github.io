"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { skylines } from "@/data/skylines";
import { isNight, onNight } from "@/lib/night";
import styles from "./cities.module.css";
import { come, has, url } from "./pictures";

/** Cities with a skyline to know them by, in the order the train passes them. */
const cities = skylines.map(({ file }) => file);
/** The first seven stand again at the end, as many as fill a wide and low window, so the row can start over unseen. */
const row = [...cities, ...cities.slice(0, 7)];
/** Where the n-th city stands in the row with a neighbour at both sides. The first ones follow each other, so that going on by one city is a short way. */
export const placeOf = (n: number) => {
  const city = n % cities.length;
  return city + cities.length + 1 < row.length ? city + cities.length : city;
};

const all = (night: boolean) => cities.map((city) => url(city, night));
/** Settles with whether all pictures of one time of day are there. Those that failed are asked for again. */
const load = async (night: boolean) => !(await Promise.all(all(night).map(come))).includes(false);

/** Skylines drifting by behind a train, by day or at night. They stand still while off the screen. */
export function Cities() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    let shown = isNight();
    let gone = false;
    void load(shown);
    // The sky changes at once. The cities change when their pictures have come, and the old ones stay until then: the sky is never empty.
    const follow = async () => {
      const night = isNight();
      if (night === shown || all(night).every(has)) {
        shown = night;
        return el.removeAttribute("data-show");
      }
      el.setAttribute("data-show", shown ? "night" : "day");
      // If one fails the old ones stay, until the cities come into view again.
      if ((await load(night)) && !gone) void follow();
    };
    const seen = new IntersectionObserver(([entry]) => {
      el.toggleAttribute("data-moving", entry.isIntersecting);
      if (entry.isIntersecting) void follow();
    });
    seen.observe(el);
    const heard = onNight(follow);
    // The other time of day is fetched once the page has settled, so that the sun and moon change the cities at once.
    let timer = 0;
    const settle = () => (timer = window.setTimeout(() => load(!isNight()), 1500));
    if (document.readyState === "complete") settle();
    else window.addEventListener("load", settle, { once: true });
    return () => {
      gone = true;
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
          <i key={i} style={{ "--day": `url(${url(city)})`, "--night": `url(${url(city, true)})` } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
