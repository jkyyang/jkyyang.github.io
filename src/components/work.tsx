"use client";

import { useEffect, useRef, useState } from "react";
import type { Item } from "@/data/item";
import { projects } from "@/data/portfolio";
import { publications } from "@/data/publication";
import styles from "./work.module.css";

const groups = [
  { id: "projects", title: "Projects", items: projects },
  { id: "papers", title: "Papers", items: publications },
];

/** Projects and papers on one screen, as cards that slide sideways like the cars of a train. */
export function Work() {
  const rail = useRef<HTMLDivElement>(null);
  const [ends, setEnds] = useState({ start: true, end: false });
  /** Which cards are on the screen, one digit each: "11000". */
  const [seen, setSeen] = useState("");

  const goTo = (index: number) => {
    const box = rail.current!;
    const card = box.querySelectorAll("section > ul > li")[index];
    const left = card.getBoundingClientRect().left - box.getBoundingClientRect().left - parseFloat(getComputedStyle(box).paddingLeft);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.scrollBy({ left, behavior: still ? "instant" : "smooth" });
  };

  const step = (by: number) => {
    const box = rail.current!;
    const card = box.querySelector("li")!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.scrollBy({ left: by * (card.offsetWidth + 16), behavior: still ? "instant" : "smooth" });
  };

  useEffect(() => {
    const box = rail.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const show = (hash: string, behavior: ScrollBehavior) => {
      const group = groups.some(({ id }) => `#${id}` === hash) && document.getElementById(hash.slice(1));
      if (group) box.scrollTo({ left: group.offsetLeft - parseFloat(getComputedStyle(box).paddingLeft), behavior });
    };
    const onScroll = () => {
      const start = box.scrollLeft < 2;
      const end = box.scrollLeft > box.scrollWidth - box.clientWidth - 2;
      setEnds((was) => (was.start === start && was.end === end ? was : { start, end }));
      const cards = [...box.querySelectorAll<HTMLElement>("section > ul > li")];
      const frame = box.getBoundingClientRect();
      setSeen(
        cards
          .map((card) => {
            // Where the card stands, without the move that rolls it in.
            const left = card.offsetLeft + card.offsetParent!.getBoundingClientRect().left;
            const shown = Math.min(left + card.offsetWidth, frame.right) - Math.max(left, frame.left);
            return shown > card.offsetWidth * 0.6 ? 1 : 0;
          })
          .join(""),
      );
    };
    const onLink = (event: MouseEvent) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      if (link) show(link.hash, still.matches ? "instant" : "smooth");
    };
    const onHash = () => show(location.hash, "instant");
    const onKey = (event: KeyboardEvent) => {
      const by = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      const { top, bottom } = box.getBoundingClientRect();
      const middle = window.innerHeight / 2;
      if (!by || event.altKey || event.ctrlKey || event.metaKey || top > middle || bottom < middle || (event.target as Element).closest("input, textarea, dialog")) return;
      event.preventDefault();
      step(by);
    };

    // A mouse can pull the cards along. Touch and trackpads scroll by themselves.
    let from: { x: number; left: number } | null = null;
    let dragged = false;
    const onDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button === 0) from = { x: event.clientX, left: box.scrollLeft };
      dragged = false;
    };
    const onMove = (event: PointerEvent) => {
      if (!from) return;
      const by = event.clientX - from.x;
      if (!dragged && Math.abs(by) < 6) return;
      dragged = true;
      box.dataset.held = "";
      box.scrollLeft = from.left - by;
    };
    const onUp = () => {
      from = null;
      delete box.dataset.held;
    };
    const onClick = (event: MouseEvent) => {
      if (dragged) event.preventDefault();
      dragged = false;
    };

    // The cards roll in the first time the screen comes up.
    let arrive: IntersectionObserver | undefined;
    let rolling = 0;
    if (!still.matches && box.getBoundingClientRect().top > window.innerHeight * 0.6) {
      box.dataset.away = "";
      arrive = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          arrive!.disconnect();
          box.dataset.away = "rolling";
          rolling = window.setTimeout(() => {
            delete box.dataset.away;
            show(location.hash, "instant");
          }, 850);
        },
        { threshold: 0.3 },
      );
      arrive.observe(box);
    }

    onHash();
    onScroll();
    box.addEventListener("scroll", onScroll, { passive: true });
    box.addEventListener("pointerdown", onDown);
    box.addEventListener("click", onClick, { capture: true });
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("popstate", onHash);
    window.addEventListener("resize", onScroll);
    window.addEventListener("keydown", onKey);
    document.addEventListener("click", onLink);
    return () => {
      arrive?.disconnect();
      clearTimeout(rolling);
      box.removeEventListener("scroll", onScroll);
      box.removeEventListener("pointerdown", onDown);
      box.removeEventListener("click", onClick, { capture: true });
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("popstate", onHash);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onLink);
    };
  }, []);

  return (
    <div data-screen className={styles.work}>
      <div className={styles.arrows}>
        <div className={styles.stops}>
          {groups
            .flatMap(({ id, items }) => items.map((item) => ({ id, item })))
            .map(({ id, item }, i) => (
              <button
                key={item.title}
                type="button"
                aria-label={item.title}
                data-group={id}
                data-seen={seen[i] === "1" || undefined}
                onClick={() => goTo(i)}
              />
            ))}
        </div>
        <button type="button" aria-label="Previous" disabled={ends.start} onClick={() => step(-1)}>
          <Arrow />
        </button>
        <button type="button" aria-label="Next" disabled={ends.end} onClick={() => step(1)}>
          <Arrow />
        </button>
      </div>
      <div ref={rail} data-rail className={styles.rail}>
        {groups.map(({ id, title, items }) => (
          <section key={id} id={id} className={styles.group}>
            <h2>
              {title} <span>{items.length}</span>
            </h2>
            <ul>
              {items.map((item) => (
                <Card key={item.title} item={item} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

function Card({ item: { title, image, facts, links } }: { item: Item }) {
  return (
    <li className={styles.card}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.src} alt={image.alt} loading="lazy" draggable={false} />
      <h3>{title}</h3>
      <dl>
        {facts.map(({ label, text, logo }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {logo && <img src={`/crests/${logo}`} alt="" />}
              {text}
            </dd>
          </div>
        ))}
      </dl>
      <p>
        {links.map((link) => (
          <a key={link.url} href={link.url} draggable={false}>
            {link.label}
          </a>
        ))}
      </p>
    </li>
  );
}

const Arrow = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
    <path d="M4 12h15M13 5l7 7-7 7" />
  </svg>
);
