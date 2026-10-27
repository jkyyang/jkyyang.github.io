"use client";

import { useEffect, useRef } from "react";
import type { Vehicle } from "@/data/vehicles";
import { fleet } from "@/lib/game";

export interface Departure {
  id: number;
  vehicle: Vehicle;
}

/** Pixels per second for each km/h, so an Acela rushes by and a freight train rolls. */
const PACE = 6.5;

/** Loads a vehicle, then drives it across the lane from left to right. */
async function cross(vehicle: Vehicle, lane: HTMLElement, speed: number, flying: boolean) {
  const image = new Image();
  image.src = `/art/vehicles/${vehicle.id}.svg`;
  image.alt = "";
  image.className = flying ? "h-auto w-full max-w-none" : "h-full w-auto max-w-none";
  await image.decode();
  lane.replaceChildren(image);
  const width = image.getBoundingClientRect().width;
  const end = window.innerWidth;
  return image.animate(
    [{ transform: `translate(${-width}px, 0)` }, { transform: `translate(${end}px, ${flying ? -0.12 * width : 0}px)` }],
    { duration: ((width + end) / speed) * 1000, fill: "both", easing: flying ? "ease-in" : "linear" },
  );
}

/**
 * The railway at the bottom of the screen, in front of the map. A vehicle the visitor sends passes here at full
 * size. Between departures other trains go by.
 */
export function Foreground({ departure, running }: { departure: Departure | null; running: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  const live = useRef(running);
  const train = useRef<Animation | null>(null);
  const plane = useRef<Animation | null>(null);
  /** The train that was sent and hasn't passed yet. */
  const next = useRef<Vehicle | null>(null);
  const callNext = useRef(() => {});

  useEffect(() => {
    live.current = running;
    for (const { current } of [train, plane]) {
      if (!running) current?.pause();
      else if (current?.playState === "paused") current.play();
    }
  }, [running]);

  // One train at a time.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const others = [...fleet.passenger.train, ...fleet.freight.train];
    let turn = 0;
    let busy = false;
    let gone = false;
    let timer: ReturnType<typeof setTimeout>;

    const run = async () => {
      clearTimeout(timer);
      if (busy || gone) return;
      busy = true;
      const vehicle = next.current ?? others[turn++ % others.length];
      next.current = null;
      try {
        const animation = await cross(vehicle, track.current!, vehicle.speed * PACE, false);
        train.current = animation;
        if (gone) return animation.cancel();
        if (!live.current) animation.pause();
        if (next.current) animation.updatePlaybackRate(5);
        await animation.finished;
      } catch {
        // The drawing didn't load. The next one may.
      }
      busy = false;
      if (!gone) timer = setTimeout(run, next.current ? 0 : 5000);
    };
    callNext.current = () => {
      if (busy) train.current?.updatePlaybackRate(5);
      else run();
    };
    timer = setTimeout(run, 600);
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!departure || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (departure.vehicle.kind === "train") {
      next.current = departure.vehicle;
      callNext.current();
      return;
    }
    cross(departure.vehicle, sky.current!, 620, true)
      .then((animation) => {
        plane.current = animation;
        if (!live.current) animation.pause();
      })
      .catch(() => {});
  }, [departure]);

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[var(--ground)]" aria-hidden="true">
      <div ref={sky} className="absolute bottom-[70%] left-0 w-[clamp(280px,40vw,820px)]" />
      <div className="tile absolute inset-0" style={{ backgroundImage: "url(/art/scenery/near.svg)" }} />
      <div className="tile absolute inset-0" style={{ backgroundImage: "url(/art/scenery/track.svg)" }} />
      {/* The drawing's rail line is at 109 of 130, the scenery's at 168 of 200. */}
      <div ref={track} className="absolute left-0 top-[29.5%] h-[65%]" />
    </div>
  );
}
