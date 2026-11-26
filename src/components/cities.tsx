"use client";

import { useEffect, useRef } from "react";
import styles from "./cities.module.css";

/** The places in the résumé, in the order the train passes them. A visit starts at Toronto. */
const cities = ["toronto", "mississauga", "chengdu", "singapore", "vancouver", "hamilton"];

/** Skylines drifting by behind a train. The row stands twice, so it can start over unseen. It stands still while off the screen. */
export function Cities() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const seen = new IntersectionObserver(([entry]) => root.current?.toggleAttribute("data-moving", entry.isIntersecting));
    seen.observe(root.current!);
    return () => seen.disconnect();
  }, []);

  return (
    <div ref={root} className={styles.cities} aria-hidden="true">
      <div>
        {[...cities, ...cities].map((city, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={`/art/skylines/${city}.svg`} alt="" draggable={false} />
        ))}
      </div>
    </div>
  );
}
