"use client";

import { useEffect, useRef } from "react";
import { tada } from "@/lib/tada";
import styles from "./line.module.css";

/** In the order of the page. Projects and Publications share a screen, side by side. A phone has room only for the short names. */
const stations = [
  { label: "Game", id: "game" },
  { label: "Jack Yang", short: "Jack", id: "about" },
  { label: "Experience", id: "experience" },
  { label: "Projects", id: "projects" },
  { label: "Publications", short: "Papers", id: "papers" },
  { label: "Contact", id: "contact" },
];

/** The bar: the page as a railway line, with a train at the part on show. The train can be pulled along it, to any station. */
export function Line() {
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    const bar = nav.current!;
    const train = bar.querySelector<HTMLElement>("[data-train]")!;
    const links = [...bar.querySelectorAll("a")];
    const parts = stations.map(({ id }) => document.getElementById(id)!);
    const rail = document.querySelector<HTMLElement>("[data-rail]")!;
    let centres: number[] = [];
    let tops: number[] = [];
    let slide = 1;
    let frame = 0;
    /** The train is out of step with the page: held by the visitor, or waiting at a station for the page to come. */
    let pulled: { by: number; from: number; x: number } | null = null;
    let waiting = 0;

    const draw = () => {
      frame = 0;
      const y = window.scrollY;
      const side = Math.min(1, rail.scrollLeft / slide);
      // How far along the line, in stations. The rail's own place counts between Projects and Publications.
      const at = [0, 1, 2, 3 + side, 5];
      let i = 0;
      while (i < 3 && y >= tops[i + 1]) i++;
      const part = Math.min(1, Math.max(0, (y - tops[i]) / (tops[i + 1] - tops[i])));
      const place = at[i] + (at[i + 1] - at[i]) * part;
      const from = Math.min(4, Math.floor(place));
      const x = centres[from] + (centres[from + 1] - centres[from]) * (place - from);
      if (pulled) return;
      if (waiting) {
        if (Math.abs(x - centres[waiting - 1]) > 3) return;
        waiting = 0;
      }
      put(x);
      mark(Math.round(place));
    };
    const put = (x: number) => (train.style.transform = `translateX(${x.toFixed(1)}px)`);
    const mark = (near: number) =>
      links.forEach((link, n) => (n === near ? link.setAttribute("aria-current", "true") : link.removeAttribute("aria-current")));
    const nearest = (x: number) => centres.reduce((best, centre, n) => (Math.abs(centre - x) < Math.abs(centres[best] - x) ? n : best), 0);
    const placeNow = () => new DOMMatrix(getComputedStyle(train).transform).e;

    const pull = (event: PointerEvent) => {
      if (event.button !== 0) return;
      event.preventDefault();
      const x = placeNow();
      train.getAnimations().forEach((animation) => animation.cancel());
      train.setPointerCapture(event.pointerId);
      train.dataset.held = "";
      waiting = 0;
      pulled = { by: event.clientX, from: x, x };
      put(x);
    };
    const move = (event: PointerEvent) => {
      if (!pulled) return;
      const before = nearest(pulled.x);
      const x = pulled.from + event.clientX - pulled.by;
      const inside = Math.min(centres[5], Math.max(centres[0], x));
      // Past the last station the train only stretches the line a little.
      pulled.x = inside + 24 * Math.tanh((x - inside) / 60);
      put(pulled.x);
      const near = nearest(pulled.x);
      if (near !== before) mark(near);
      if (x <= centres[0]) release();
    };
    /** Runs into the nearest station, and the page follows. The first station is the game. */
    const release = () => {
      if (!pulled) return;
      const { x, from } = pulled;
      pulled = null;
      delete train.dataset.held;
      const near = nearest(x);
      if (Math.abs(x - from) < 3 || near === nearest(from)) {
        train.animate([{ transform: `translateX(${x}px)` }, { transform: `translateX(${from}px)` }], { duration: 300, easing: "ease-out" });
        return draw();
      }
      waiting = near + 1;
      mark(near);
      put(centres[near]);
      train.animate([{ transform: `translateX(${x}px)` }, { transform: `translateX(${centres[near]}px)` }], { duration: 240, easing: "ease-out" });
      // If the page is stopped on its way, the train goes back to it.
      setTimeout(() => {
        waiting = 0;
        draw();
      }, 1600);
      if (near === 0) tada(links[0]);
      links[near].click();
    };
    const keep = (event: TouchEvent) => event.stopPropagation();
    const measure = () => {
      const left = bar.getBoundingClientRect().left;
      centres = links.map((link) => {
        const box = link.getBoundingClientRect();
        return box.left + box.width / 2 - left;
      });
      const last = document.documentElement.scrollHeight - window.innerHeight;
      const top = (el: HTMLElement) => el.getBoundingClientRect().top + window.scrollY - bar.offsetHeight;
      tops = [0, top(parts[1]), top(parts[2]), top(parts[3]), Math.min(last, top(parts[5]))];
      slide = Math.max(1, Math.min(rail.scrollWidth - rail.clientWidth, parts[4].offsetLeft - parts[3].offsetLeft));
      draw();
    };
    const queue = () => (frame ||= requestAnimationFrame(draw));

    train.addEventListener("pointerdown", pull);
    train.addEventListener("pointermove", move);
    train.addEventListener("pointerup", release);
    train.addEventListener("pointercancel", release);
    // The page doesn't turn while the train is pulled.
    train.addEventListener("touchstart", keep, { passive: true });

    measure();
    const size = new ResizeObserver(measure);
    size.observe(document.body);
    size.observe(bar);
    // Scrolling doesn't bubble, so this also hears the rail.
    document.addEventListener("scroll", queue, { capture: true, passive: true });
    return () => {
      cancelAnimationFrame(frame);
      train.removeEventListener("pointerdown", pull);
      train.removeEventListener("pointermove", move);
      train.removeEventListener("pointerup", release);
      train.removeEventListener("pointercancel", release);
      train.removeEventListener("touchstart", keep);
      size.disconnect();
      document.removeEventListener("scroll", queue, { capture: true });
    };
  }, []);

  return (
    <nav ref={nav} className={styles.line} aria-label="Page">
      {stations.map(({ label, short = label, id }) => (
        <a key={id} href={`#${id}`}>
          <span className={styles.long}>{label}</span>
          <span className={styles.short}>{short}</span>
        </a>
      ))}
      <span data-train className={styles.train} aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </nav>
  );
}
