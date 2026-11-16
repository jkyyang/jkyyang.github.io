"use client";

import { useEffect, useRef } from "react";
import { vehicles } from "@/data/vehicles";
import styles from "./scene.module.css";

const art = (id: string) => `/art/vehicles/${id}.svg`;
const planes = vehicles.filter(({ kind, role }) => kind === "plane" && role !== "private").map(({ id }) => id);
const trains = vehicles.filter(({ kind }) => kind === "train").map(({ id }) => id);

/** Seconds a vehicle takes to come in. */
const ARRIVAL = 2.6;

/**
 * One vehicle with its own traffic: it comes in from the left, waits, leaves to the right, and the next one follows.
 * It can be tugged and springs back. A click or a push to the right sends it off.
 */
function run(img: HTMLImageElement, ids: string[], wait: number, flies: boolean) {
  const scene = img.parentElement!;
  let next = ids.indexOf(img.dataset.id!);
  let state: "coming" | "waiting" | "leaving" | "away" = "coming";
  let width = 0;
  let from = 0;
  let x = 0;
  let speed = 0;
  let time = 0;
  let clock = 0;
  let held: { id: number; x: number; start: number; moved: boolean } | null = null;
  let tug = 0;

  function measure() {
    width = scene.clientWidth;
    from = -(img.offsetLeft + img.offsetWidth + 20);
    // The front of a train is all that shows, so it needs only the width of the scene.
    if (!flies) from = -width;
  }

  function draw() {
    const out = Math.max(0, x);
    const y = flies ? Math.sin(clock * 1.1) * 6 - out * 0.16 : 0;
    const tilt = flies ? -Math.min(7, out * 0.03) : 0;
    img.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${tilt.toFixed(2)}deg)`;
  }

  function leave() {
    state = "leaving";
    held = null;
    tug = 0;
  }

  async function change() {
    state = "away";
    next = (next + 1) % ids.length;
    const picture = new Image();
    picture.src = art(ids[next]);
    await picture.decode().catch(() => {});
    img.src = picture.src;
    measure();
    x = from;
    time = speed = 0;
    state = "coming";
    draw();
  }

  function step(seconds: number) {
    clock += seconds;
    if (state === "coming") {
      time += seconds;
      const t = Math.min(1, time / ARRIVAL);
      x = from * (1 - t) ** 3;
      if (t === 1) {
        state = "waiting";
        time = speed = 0;
      }
    } else if (state === "waiting") {
      const grip = held?.moved;
      for (let i = 0; i < 4; i++) {
        speed += (((tug - x) * (grip ? 420 : 130) - speed * (grip ? 36 : 10)) * seconds) / 4;
        x += (speed * seconds) / 4;
      }
      if (!held) time += seconds;
      if (time > wait) leave();
    } else if (state === "leaving") {
      speed = Math.min(1300, Math.max(speed, 0) + 620 * seconds);
      x += speed * seconds;
      // Gone when the last of it has passed the right edge.
      if (img.offsetLeft + x > width + 40) void change();
    }
    if (state !== "away") draw();
  }

  function onDown(event: PointerEvent) {
    if (event.button !== 0 || (state !== "waiting" && state !== "coming")) return;
    event.preventDefault();
    if (state === "coming") {
      state = "waiting";
      speed = 0;
    }
    held = { id: event.pointerId, x: event.clientX, start: x, moved: false };
    tug = x;
  }

  function onMove(event: PointerEvent) {
    if (!held || event.pointerId !== held.id) return;
    const by = event.clientX - held.x;
    if (!held.moved && Math.abs(by) < 5) return;
    held.moved = true;
    img.dataset.held = "";
    tug = held.start + 180 * Math.tanh(by / 180);
  }

  function onUp(event: PointerEvent) {
    if (!held || event.pointerId !== held.id) return;
    const { moved } = held;
    held = null;
    tug = time = 0;
    delete img.dataset.held;
    if (event.type === "pointerup" && (!moved || speed > 600)) leave();
  }

  img.addEventListener("pointerdown", onDown);
  addEventListener("pointermove", onMove);
  addEventListener("pointerup", onUp);
  addEventListener("pointercancel", onUp);
  addEventListener("resize", measure);
  measure();
  x = from;
  draw();
  return {
    step,
    stop() {
      img.removeEventListener("pointerdown", onDown);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", onUp);
      removeEventListener("pointercancel", onUp);
      removeEventListener("resize", measure);
      img.style.transform = "";
    },
  };
}

/** Sky with planes, and trains on the land below. */
export function Scene() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scene = root.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const [plane, train] = scene.querySelectorAll("img");
    const traffic = [run(plane, planes, 9, true), run(train, trains, 6, false)];
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      const seconds = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      traffic.forEach(({ step }) => step(seconds));
      frame = requestAnimationFrame(tick);
    };
    // Still while it is off the screen.
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (entry.isIntersecting) frame = requestAnimationFrame(tick);
    });
    seen.observe(scene);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(frame);
      traffic.forEach(({ stop }) => stop());
    };
  }, []);

  return (
    <div ref={root} className={styles.scene} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={art("porter")} data-id="porter" alt="" draggable={false} className={styles.plane} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={art("cpkc")} data-id="cpkc" alt="" draggable={false} className={styles.train} />
    </div>
  );
}
