"use client";

import { useEffect, useRef } from "react";
import { vehicles } from "@/data/vehicles";
import { still } from "@/lib/motion";
import { art, drive, whileSeen } from "@/lib/traffic";
import { Cities } from "./cities";
import { Edge } from "./edge";
import styles from "./scene.module.css";

const planes = vehicles.filter(({ kind, role }) => kind === "plane" && role !== "private").map(({ id }) => id as string);
const trains = vehicles.filter(({ kind }) => kind === "train").map(({ id }) => id as string);
const after = (ids: string[]) => (id: string) => ids[(ids.indexOf(id) + 1) % ids.length];

/** Seconds between one departure and the next. A train and a plane take turns, so only one of them ever moves. */
const REST = 16;
/** How steeply the plane climbs where it rests. The same slope is in scene.module.css. */
const SLOPE = 0.16;

/** The sky with a plane, and one train along the whole foot of the page. The sky's edge can be pulled both ways: edge.tsx. */
export function Scene() {
  const sky = useRef<HTMLDivElement>(null);
  const plane = useRef<HTMLImageElement>(null);
  const train = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (still()) return;
    const traffic = [
      drive(train.current!, { first: "cpkc", next: after(trains), flies: () => false, wait: Infinity, there: true }),
      drive(plane.current!, { first: "porter", next: after(planes), flies: () => true, wait: Infinity, slope: SLOPE, there: true }),
    ];
    let clock = 0;
    let turn = 0;
    const rest = whileSeen(sky.current!, (seconds) => {
      clock += seconds;
      if (clock > REST && traffic[turn].go()) {
        clock = 0;
        turn = 1 - turn;
      }
      traffic.forEach(({ step }) => step(seconds));
    });
    return () => {
      rest();
      traffic.forEach(({ stop }) => stop());
    };
  }, []);

  return (
    <>
      <div ref={sky} className={styles.scene} aria-hidden="true">
        <div className={styles.sky}>
          <div className={styles.view}>
            <Cities />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={plane} src={art("porter")} alt="" draggable={false} className={styles.plane} />
          </div>
        </div>
      </div>
      <div className={styles.rail} data-rail aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={train} src={art("cpkc")} alt="" draggable={false} className={styles.train} />
      </div>
      <Edge />
    </>
  );
}
