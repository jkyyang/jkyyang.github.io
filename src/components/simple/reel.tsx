"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Explain } from "@/components/explain";
import type { Item } from "@/data/item";
import { calm } from "@/lib/motion";
import styles from "./simple.module.css";

/** "VisNARN, a route planner" is called VisNARN already, and "ReflexGest: Recognizing" ReflexGest, so only the rest is said under it. */
const rest = ({ title, short }: Item) => {
  const said = /^[,:] /.test(title.slice(short.length)) && title.startsWith(short) ? title.slice(short.length + 2) : title;
  return said[0].toUpperCase() + said.slice(1);
};

/**
 * One item at a time. The screen stays while the page scrolls through the items: the line beside the chosen name fills, and when it is full the
 * next name opens and its picture follows from below.
 */
export function Reel({ id, title, items }: { id: string; title: string; items: Item[] }) {
  const root = useRef<HTMLElement>(null);
  const [chosen, choose] = useState(0);
  const count = items.length;

  /** The way the page scrolls through the items, in pixels. */
  const way = () => root.current!.offsetHeight - root.current!.firstElementChild!.clientHeight;

  useEffect(() => {
    const box = root.current!;
    let frame = 0;
    const look = () => {
      frame = 0;
      const top = parseFloat(getComputedStyle(box.firstElementChild!).top) - box.getBoundingClientRect().top;
      const at = Math.min(count - 0.001, Math.max(0, (top / way()) * count));
      choose(Math.floor(at));
      box.style.setProperty("--part", (at % 1).toFixed(3));
    };
    const queue = () => (frame ||= requestAnimationFrame(look));
    look();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", queue);
      removeEventListener("resize", queue);
    };
  }, [count]);

  const go = (n: number) => {
    const box = root.current!;
    const top = box.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(box.firstElementChild!).top);
    scrollTo({ top: top + (way() * (n + 0.05)) / count, behavior: calm() ? "instant" : "smooth" });
  };

  return (
    <section ref={root} id={id} className={styles.reel} style={{ "--count": count, "--chosen": chosen } as CSSProperties}>
      <div className={`page ${styles.screen}`}>
        <h2>{title}</h2>
        <ol>
          {items.map((item, n) => (
            <li key={item.short} data-chosen={n === chosen || undefined} data-past={n < chosen || undefined}>
              <button type="button" aria-expanded={n === chosen} onClick={() => go(n)}>
                {item.short}
              </button>
              <div className={styles.more}>
                <div>
                  <p>{rest(item)}</p>
                  <p className={styles.made}>{item.explain ? item.place?.text : item.facts.find(({ label }) => label === "Built with")?.text}</p>
                  {item.links.length > 0 && (
                    <p className={styles.go}>
                      {item.links.map(({ label, url }) => (
                        <a key={url} href={url}>
                          {label}
                        </a>
                      ))}
                    </p>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>
        <div className={styles.frame}>
          {items.map(({ short, image, explain }, n) => (
            <div key={short} style={{ "--n": n } as CSSProperties} data-chosen={n === chosen || undefined}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.src} alt={image.alt} loading="lazy" decoding="sync" draggable={false} data-whole={image.whole} style={{ objectPosition: `${image.keep ?? "center"} ${image.top ? "top" : "center"}` }} />
              {explain && <Explain {...explain} image={image} />}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
