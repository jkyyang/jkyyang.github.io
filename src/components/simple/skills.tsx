"use client";

import { useState } from "react";
import { aboutMe } from "@/data/aboutme";
import styles from "./simple.module.css";

/** The fields in one row, and the skills of one of them under it. */
export function Skills() {
  const [chosen, choose] = useState(0);
  return (
    <div className={styles.skills}>
      <div role="group" aria-label="Skills">
        {aboutMe.skills.map(({ label }, i) => (
          <button key={label} type="button" aria-pressed={i === chosen} onClick={() => choose(i)}>
            {label}
          </button>
        ))}
      </div>
      {/* All stand in one cell, so the page keeps its height. */}
      <div aria-live="polite">
        {aboutMe.skills.map(({ label, text }, i) => (
          <p key={label} data-chosen={i === chosen || undefined}>
            {text}
          </p>
        ))}
      </div>
    </div>
  );
}
