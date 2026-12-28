"use client";

import { useSyncExternalStore } from "react";
import { isNight, onNight, turn } from "@/lib/night";
import styles from "./night.module.css";

export const Sun = () => (
  <>
    <circle cx="12" cy="12" r="6" />
    <path
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      d="M20.6 12.0L23.0 12.0M18.1 18.1L19.8 19.8M12.0 20.6L12.0 23.0M5.9 18.1L4.2 19.8M3.4 12.0L1.0 12.0M5.9 5.9L4.2 4.2M12.0 3.4L12.0 1.0M18.1 5.9L19.8 4.2"
    />
  </>
);
export const Moon = () => <path d="M20.6 14.6A9.2 9.2 0 1 1 10 2.6a7.4 7.4 0 0 0 10.6 12z" />;

/** The sun over the landscape by day and the moon at night. A press lets evening fall or morning come: evening.ts. On a phone it stands above the name. */
export function Night() {
  const night = useSyncExternalStore(onNight, isNight, () => false);
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- The simple page starts fresh, without the scripts of this one. */}
      <a href="/" className={styles.simple}>
        Simple version
      </a>
      <button type="button" className={styles.night} aria-label="Night mode" aria-pressed={night} onClick={turn}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <g className={styles.sun}>
            <Sun />
          </g>
          <g className={styles.moon}>
            <Moon />
          </g>
        </svg>
      </button>
    </>
  );
}
