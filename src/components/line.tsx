"use client";

import { useEffect, useRef } from "react";
import styles from "./line.module.css";

/** In the order of the page. Projects and Papers share a screen, side by side. */
const stations = [
  { label: "Game", id: "game" },
  { label: "Jack Yang", id: "about" },
  { label: "Experience", id: "experience" },
  { label: "Projects", id: "projects" },
  { label: "Papers", id: "papers" },
  { label: "Contact", id: "contact" },
];

/** The bar: the page as a railway line, with a train at the part on show. */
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

    const draw = () => {
      frame = 0;
      const y = window.scrollY;
      const side = Math.min(1, rail.scrollLeft / slide);
      // How far along the line, in stations. The rail's own place counts between Projects and Papers.
      const at = [0, 1, 2, 3 + side, 5];
      let i = 0;
      while (i < 3 && y >= tops[i + 1]) i++;
      const part = Math.min(1, Math.max(0, (y - tops[i]) / (tops[i + 1] - tops[i])));
      const place = at[i] + (at[i + 1] - at[i]) * part;
      const from = Math.min(4, Math.floor(place));
      const x = centres[from] + (centres[from + 1] - centres[from]) * (place - from);
      train.style.transform = `translateX(${x.toFixed(1)}px)`;
      const near = Math.round(place);
      links.forEach((link, n) => (n === near ? link.setAttribute("aria-current", "true") : link.removeAttribute("aria-current")));
    };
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

    measure();
    const size = new ResizeObserver(measure);
    size.observe(document.body);
    size.observe(bar);
    // Scrolling doesn't bubble, so this also hears the rail.
    document.addEventListener("scroll", queue, { capture: true, passive: true });
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      document.removeEventListener("scroll", queue, { capture: true });
    };
  }, []);

  return (
    <nav ref={nav} className={styles.line} aria-label="Page">
      {stations.map(({ label, id }) => (
        <a key={id} href={`#${id}`}>
          {id === "about" ? (
            <span>
              Jack<span className={styles.long}>&nbsp;Yang</span>
            </span>
          ) : (
            label
          )}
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
