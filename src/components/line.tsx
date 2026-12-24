"use client";

import { useEffect, useRef } from "react";
import styles from "./line.module.css";

/** In the order of the page. The game has no station: it is behind the line on the first screen. On a computer Projects and Publications share a screen. A phone has room only for the short names. */
const stations = [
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
    const work = document.querySelector<HTMLElement>("[data-work]")!;
    const shared = matchMedia("(min-width: 1024px)");
    let centres: number[] = [];
    let tops: number[] = [];
    /** On a shared screen: 0 at Projects, 1 at Publications, and between them while the train runs over. */
    let side = 0;
    let ticked = 0;
    let frame = 0;
    /** The train is out of step with the page: held by the visitor, or waiting at a station for the page to come. */
    let pulled: { by: number; from: number; x: number } | null = null;
    let waiting = 0;

    const draw = (now = performance.now()) => {
      frame = 0;
      const y = window.scrollY;
      const goal = work.dataset.work === "papers" ? 1 : 0;
      if (side !== goal) {
        const by = ticked ? Math.max(0, Math.min(0.1, (now - ticked) / 400)) : 0;
        ticked = now;
        side = Math.abs(goal - side) <= by ? goal : side + Math.sign(goal - side) * by;
        queue();
      } else ticked = 0;
      // How far along the line, in stations.
      const at = shared.matches ? [0, 1, 2 + side, 4] : [0, 1, 2, 3, 4];
      let i = 0;
      while (i < at.length - 2 && y >= tops[i + 1]) i++;
      const part = Math.min(1, Math.max(0, (y - tops[i]) / (tops[i + 1] - tops[i])));
      const place = at[i] + (at[i + 1] - at[i]) * part;
      const from = Math.min(3, Math.floor(place));
      const x = centres[from] + (centres[from + 1] - centres[from]) * (place - from);
      if (pulled) return;
      if (waiting) {
        if (Math.abs(x - centres[waiting - 1]) > 3) return;
        waiting = 0;
      }
      put(x);
      // The next part is on show once it has come half way up the window.
      mark(Math.round(y > tops[i + 1] - window.innerHeight / 2 ? at[i + 1] : at[i]));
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
      const inside = Math.min(centres[4], Math.max(centres[0], x));
      // Past either end the train only stretches the line a little.
      pulled.x = inside + 24 * Math.tanh((x - inside) / 60);
      put(pulled.x);
      const near = nearest(pulled.x);
      if (near !== before) mark(near);
    };
    /** Runs into the nearest station, and the page follows. */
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
      links[near].click();
    };
    const measure = () => {
      const left = bar.getBoundingClientRect().left;
      centres = links.map((link) => {
        const box = link.getBoundingClientRect();
        return box.left + box.width / 2 - left;
      });
      const last = document.documentElement.scrollHeight - window.innerHeight;
      const top = (el: HTMLElement) => el.getBoundingClientRect().top + window.scrollY - bar.offsetHeight;
      tops = [top(parts[0]), top(parts[1]), top(work), ...(shared.matches ? [] : [top(parts[3]) - 24]), Math.min(last, top(parts[4]))];
      draw();
    };
    const queue = () => (frame ||= requestAnimationFrame(draw));

    train.addEventListener("pointerdown", pull);
    train.addEventListener("pointermove", move);
    train.addEventListener("pointerup", release);
    train.addEventListener("pointercancel", release);

    measure();
    const size = new ResizeObserver(measure);
    size.observe(document.body);
    size.observe(bar);
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("work", queue);
    return () => {
      cancelAnimationFrame(frame);
      train.removeEventListener("pointerdown", pull);
      train.removeEventListener("pointermove", move);
      train.removeEventListener("pointerup", release);
      train.removeEventListener("pointercancel", release);
      size.disconnect();
      window.removeEventListener("scroll", queue);
      window.removeEventListener("work", queue);
    };
  }, []);

  return (
    <nav ref={nav} className={styles.line} aria-label="Page">
      {stations.map(({ label, short = label, id }, n) => (
        <a key={id} href={`#${id}`} aria-current={n === 0 || undefined}>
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
