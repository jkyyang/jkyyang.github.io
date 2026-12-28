"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "@/components/night";
import { isNight, onNight, turn } from "@/lib/night";
import styles from "./simple.module.css";

/** The sun or moon, and the way back to the full page. */
export function Look() {
  const night = useSyncExternalStore(onNight, isNight, () => false);
  return (
    <div className={styles.look}>
      <a href="/full">Full version</a>
      <button type="button" aria-label="Night mode" aria-pressed={night} onClick={turn}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <g className={styles.sun}>
            <Sun />
          </g>
          <g className={styles.moon}>
            <Moon />
          </g>
        </svg>
      </button>
    </div>
  );
}
