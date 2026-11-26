"use client";

import { useEffect, useRef } from "react";
import { vehicles } from "@/data/vehicles";
import { art, drive, whileSeen } from "@/lib/traffic";
import { Cities } from "./cities";
import { Edge } from "./edge";
import styles from "./scene.module.css";

const planes = vehicles.filter(({ kind, role }) => kind === "plane" && role !== "private").map(({ id }) => id as string);
const trains = vehicles.filter(({ kind }) => kind === "train").map(({ id }) => id as string);
const after = (ids: string[]) => (id: string) => ids[(ids.indexOf(id) + 1) % ids.length];

/** Sky with planes, and trains on the land below. The line at its left can be pulled. */
export function Scene() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scene = root.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const [plane, train] = scene.querySelectorAll<HTMLImageElement>(":scope > img");
    const traffic = [
      drive(plane, { first: "porter", next: after(planes), flies: () => true, wait: 9 }),
      drive(train, { first: "cpkc", next: after(trains), flies: () => false, wait: 6 }),
    ];
    const rest = whileSeen(scene, (seconds) => traffic.forEach(({ step }) => step(seconds)));
    return () => {
      rest();
      traffic.forEach(({ stop }) => stop());
    };
  }, []);

  return (
    <>
      <div className={`${styles.scene} ${styles.pale}`} aria-hidden="true">
        <Cities />
      </div>
      <div ref={root} className={styles.scene} aria-hidden="true">
        <Cities />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={art("porter")} alt="" draggable={false} className={styles.plane} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={art("cpkc")} alt="" draggable={false} className={styles.train} />
      </div>
      <Edge />
    </>
  );
}
