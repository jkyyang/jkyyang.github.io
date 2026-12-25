"use client";

import { useEffect, useRef } from "react";
import { rides } from "@/data/rides";
import { skylines } from "@/data/skylines";
import { still } from "@/lib/motion";
import { offerEvening, onNight } from "@/lib/night";
import { art, drive, whileSeen } from "@/lib/traffic";
import { within } from "@/lib/wait";
import { Edge } from "./edge";
import { speller } from "./letters";
import { Moon, Sun } from "./night";
import styles from "./scene.module.css";
import skylineStyles from "./skyline.module.css";
import { rowOf, skyline } from "./skyline";
import { Stations } from "./stations";

/** Seconds a city stays. Then its train leaves, and the next one brings the next city. */
const STAY = 16;
/** Seconds after the train until the plane follows. */
const PLANE = 1.3;
/** Milliseconds a train waits outside for the pictures of its city. After that one comes to the city that stands there. */
const PATIENCE = 2500;
/** How steeply the plane climbs where it rests. The same slope is in scene.module.css. */
const SLOPE = 0.16;

const first = rides[skylines[0].file];

/** The sky with a city and a plane, and one train along the whole foot of the page. Every train brings a city. The sky's edge can be pulled both ways: edge.tsx. */
export function Scene() {
  const scene = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  const city = useRef<HTMLDivElement>(null);
  const plane = useRef<HTMLImageElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const train = useRef<HTMLImageElement>(null);
  const board = useRef<HTMLParagraphElement>(null);
  const stops = useRef<HTMLFieldSetElement>(null);

  useEffect(() => {
    const section = scene.current!.parentElement!;
    const dots = [...stops.current!.querySelectorAll("input")];
    const spell = speller(board.current!, skylines[0].name);
    const view = skyline({
      city: city.current!,
      sky: sky.current!,
      rail: rail.current!,
      section,
      onCity(n, atOnce) {
        dots[n].checked = true;
        spell(skylines[n].name, atOnce);
      },
    });

    /** Which of its trains and planes a city gets next. */
    const turns = { trains: new Map([[0, 0]]), planes: new Map([[0, 0]]) };
    const ride = (kind: "trains" | "planes", n: number): string => {
      const all = rides[skylines[n].file][kind];
      const turn = ((turns[kind].get(n) ?? -1) + 1) % all.length;
      turns[kind].set(n, turn);
      return all[turn];
    };

    /** The city that the next train brings. Null if it comes to the one that stands there. */
    let bringing: number | null = null;
    /** The visitor has picked a city while no train stood there. The next one comes for it and brings no other. */
    let picked = false;
    /** Counts the picks, and tells whoever waits of the next one. */
    let picks = 0;
    let heard = () => {};
    let clock = 0;
    let planeIn = 0;

    /** Chooses the city of the next train, and again if the visitor picks one meanwhile. A city that can't be shown is passed over. */
    async function choose(): Promise<number> {
      const at = picks;
      const pick = new Promise<null>((done) => (heard = () => done(null)));
      const found = await within(PATIENCE, Promise.race([picked ? view.arrived() : view.next(), pick]));
      if (at !== picks) return choose();
      bringing = picked ? null : (found ?? null);
      return bringing ?? view.here();
    }

    const pick = (event: Event) => {
      picked = trains?.gone() ?? false;
      clock = 0;
      picks++;
      heard();
      if (picked) trains!.anew();
      view.show(Number((event.target as HTMLInputElement).value));
    };

    const [trains, planes] = still()
      ? []
      : [
          drive(train.current!, {
            first: first.trains[0],
            next: async () => ride("trains", await choose()),
            flies: () => false,
            wait: Infinity,
            there: true,
            leaves: () => {
              picked = false;
              if (!planes!.held()) planes!.depart();
              void view.next();
            },
            comes: () => {
              if (bringing !== null) view.show(bringing, trains!.passes);
              picked = false;
              planeIn = PLANE;
            },
          }),
          drive(plane.current!, { first: first.planes[0], next: () => ride("planes", view.here()), flies: () => true, wait: Infinity, slope: SLOPE, there: true }),
        ];

    const rest = whileSeen(
      scene.current!,
      (seconds) => {
        trains?.step(seconds);
        planes?.step(seconds);
        view.step();
        if (planeIn > 0 && (planeIn -= seconds) <= 0) planes?.to(ride("planes", view.here()));
        if (!trains || trains.gone() || !view.free()) return void (clock = 0);
        clock += seconds;
        // The next city comes from the net while this one rests.
        if (clock > 1.5 && clock - seconds <= 1.5) void view.next();
        if (clock > STAY && trains.go()) clock = 0;
      },
      (seen) => {
        trains?.see(seen);
        planes?.see(seen);
        view.see(seen);
      },
    );
    const evening = offerEvening(view.fall);
    const night = onNight(view.follow);
    // A new size of the window ends what is half way. At rest the styles follow by themselves.
    let size = "";
    const sized = new ResizeObserver(([{ contentRect }]) => {
      const now = `${contentRect.width} ${contentRect.height}`;
      if (size && size !== now) view.settle();
      size = now;
    });
    sized.observe(city.current!);
    stops.current!.addEventListener("change", pick);
    const group = stops.current!;
    view.begin();
    return () => {
      group.removeEventListener("change", pick);
      sized.disconnect();
      night();
      evening();
      rest();
      trains?.stop();
      planes?.stop();
      view.stop();
    };
  }, []);

  return (
    <>
      <div ref={scene} className={styles.scene} aria-hidden="true">
        <div ref={sky} className={styles.sky}>
          <i className={styles.stars} />
          <div className={styles.view}>
            <svg viewBox="0 0 24 24" data-glyph="sun" className={styles.glyph}>
              <Sun />
            </svg>
            <svg viewBox="0 0 24 24" data-glyph="moon" className={styles.glyph}>
              <Moon />
            </svg>
            {/* The first city is in the page. After that skyline.ts changes it, as the tiles move too often for React. */}
            <div ref={city} className={skylineStyles.city} data-skyline dangerouslySetInnerHTML={FIRST} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={plane} src={art(first.planes[0])} alt="" draggable={false} className={styles.plane} />
          </div>
        </div>
      </div>
      <div ref={rail} className={styles.rail} data-rail aria-hidden="true">
        <i className={styles.land} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={train} src={art(first.trains[0])} alt="" draggable={false} className={styles.train} />
      </div>
      <Stations board={board} stops={stops} />
      <Edge />
    </>
  );
}

const FIRST = { __html: rowOf(0) };
