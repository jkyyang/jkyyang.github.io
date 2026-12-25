"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Explanation, Item } from "@/data/item";
import { still } from "@/lib/motion";
import { onNight } from "@/lib/night";
import type { Spot } from "@/lib/explain";
import styles from "./explain.module.css";

/** How long a step plays, in milliseconds. */
const LONG = 6000;
/** How far back the drawing of a hand looks, in samples of 40 ms: the paper's gestures take up to four seconds. */
const [SAMPLE, KEPT] = [40, 100];

/** What a paper does: its own figure, then a drawing in three steps. They play one after another when it comes into view, and any can be chosen. On the lamp the pointer is the hand. */
export function Explain({ scene, figure, steps, image }: Explanation & { image: Item["image"] }) {
  const parts = [figure, ...steps];
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const go = useRef<(step: number) => void>(() => {});
  const [step, setStep] = useState(0);

  useEffect(() => {
    const [box, sheet] = [root.current!, canvas.current!];
    let over = false;
    let seen = false;
    let frame = 0;
    let now = 0;
    let begun = 0;
    let p = 0;
    let auto = true;
    let begunOnce = false;
    let paint = () => {};
    let trail: Spot[] | null = null;
    let hand: Spot | null = null;
    let sampled = 0;

    const start = (to: number, by: "itself" | "visitor") => {
      now = to;
      begun = performance.now();
      p = still() ? 1 : 0;
      auto = by === "itself" && !still();
      begunOnce = true;
      hand = trail = null;
      setStep(to);
      wake();
    };
    const tick = (time: number) => {
      frame = 0;
      if (!seen || over) return;
      if (hand && trail) {
        for (sampled = Math.max(sampled, time - KEPT * SAMPLE); sampled < time; sampled += SAMPLE) trail.push(hand);
        trail.splice(0, trail.length - KEPT);
      } else if (p < 1) p = Math.min(1, Math.max(0, (time - begun) / LONG));
      paint();
      if (hand) wake();
      else if (p < 1) wake();
      else if (auto && now < steps.length) start(now + 1, "itself");
    };
    const wake = () => {
      if (!frame && seen && !over) frame = requestAnimationFrame(tick);
    };
    /** The clock of a step stands still under the visitor's hand and out of view. */
    const resume = () => {
      begun = performance.now() - p * LONG;
      wake();
    };
    go.current = (to) => start(to, "visitor");

    const watch = new IntersectionObserver(
      ([{ intersectionRatio, intersectionRect, rootBounds }]) => {
        // A window too low for so much of it shows as much as it can.
        const enough = intersectionRatio >= 0.6 || (!!rootBounds && intersectionRect.height >= rootBounds.height * 0.6);
        if (enough === seen) return;
        seen = enough;
        if (!seen) hand = trail = null;
        else if (auto || !begunOnce) start(0, "itself");
        else resume();
      },
      { threshold: [0, 0.2, 0.3, 0.4, 0.5, 0.6] },
    );
    const size = new ResizeObserver(() => paint());
    const offNight = onNight(() => paint());
    const clean: (() => void)[] = [];

    // The drawings come when the paper is near.
    const near = new IntersectionObserver(
      async ([{ isIntersecting }]) => {
        if (!isIntersecting) return;
        near.disconnect();
        const { scenes, handAt, REACH } = await import("@/lib/explain");
        await document.fonts.ready;
        if (over) return;
        const g = sheet.getContext("2d")!;
        paint = () => {
          const { clientWidth: w, clientHeight: h } = sheet;
          const dense = Math.min(3, devicePixelRatio);
          if (sheet.width !== Math.round(w * dense) || sheet.height !== Math.round(h * dense)) [sheet.width, sheet.height] = [Math.round(w * dense), Math.round(h * dense)];
          g.setTransform(dense, 0, 0, dense, 0, 0);
          g.clearRect(0, 0, w, h);
          const css = getComputedStyle(box);
          if (now) scenes[scene]({ g, w, h, color: (name) => css.getPropertyValue(name), font: css.fontFamily }, now - 1, p, trail);
        };
        paint();
        box.dataset.ready = "";
        watch.observe(box);
        // The window can move to a sharper screen without a new size.
        let sharp: MediaQueryList;
        const listen = () => {
          sharp = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
          sharp.addEventListener("change", onSharp);
        };
        const onSharp = () => {
          sharp.removeEventListener("change", onSharp);
          paint();
          listen();
        };
        listen();
        clean.push(() => sharp.removeEventListener("change", onSharp));
        if (scene !== "reflex" || still()) return;
        const move = (event: PointerEvent) => {
          if (!now) return;
          const { left, top } = sheet.getBoundingClientRect();
          hand = handAt(sheet.clientWidth, sheet.clientHeight, event.clientX - left, event.clientY - top);
          if (!trail) {
            trail = [];
            sampled = performance.now();
          }
          sheet.toggleAttribute("data-hand", Math.max(Math.abs(hand.x), Math.abs(hand.y)) < REACH);
          wake();
        };
        const leave = () => {
          if (!hand) return;
          hand = trail = null;
          resume();
        };
        sheet.addEventListener("pointermove", move);
        for (const end of ["pointerleave", "pointercancel"]) sheet.addEventListener(end, leave);
        clean.push(() => {
          sheet.removeEventListener("pointermove", move);
          for (const end of ["pointerleave", "pointercancel"]) sheet.removeEventListener(end, leave);
        });
      },
      { rootMargin: "600px" },
    );
    near.observe(box);
    size.observe(sheet);
    return () => {
      over = true;
      cancelAnimationFrame(frame);
      [near, watch, size].forEach((one) => one.disconnect());
      offNight();
      clean.forEach((stop) => stop());
    };
  }, [scene, steps.length]);

  return (
    <div ref={root} className={styles.explain}>
      <div className={styles.sheet}>
        <canvas ref={canvas} aria-hidden="true" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image.src} alt="" loading="lazy" decoding="sync" draggable={false} data-whole={image.whole} data-off={step > 0 || undefined} />
      </div>
      <ol>
        {parts.map(({ name, text }, i) => (
          <li key={name} style={{ "--n": i } as CSSProperties}>
            <button type="button" aria-pressed={i === step} onClick={() => go.current(i)}>
              <span className={styles.name}>{name}</span>
              <span className={styles.text}>{text}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
