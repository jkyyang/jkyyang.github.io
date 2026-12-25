"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Item } from "@/data/item";
import { projects } from "@/data/portfolio";
import { publications } from "@/data/publication";
import { still } from "@/lib/motion";
import { Cities, placeOf } from "./cities";
import { Explain } from "./explain";
import { Names } from "./names";
import styles from "./work.module.css";

/** Two lines of stations. `first` is the place of a line's first item among all items. */
const groups = [
  { id: "projects", title: "Projects", items: projects, first: 0 },
  { id: "papers", title: "Publications", items: publications, first: projects.length },
];
const total = projects.length + publications.length;
const groupOf = (n: number) => groups.findLast(({ first }) => n >= first)!;

/** From this width all items stand in an index and one is shown large. Narrower, they stand one under the other. */
const WIDE = "(min-width: 1024px)";

/** Projects and papers on one screen: an index along two lines, and the chosen one large beside it. */
export function Work() {
  const root = useRef<HTMLDivElement>(null);
  const [chosen, choose] = useState(0);

  // The bar's train stands at the chosen item's group.
  useEffect(() => {
    window.dispatchEvent(new Event("work"));
    // The keys move on from the item that was clicked, so the outline goes with them, also out of a drawing that leaves.
    if (document.activeElement?.matches("[data-work] button")) root.current!.querySelector<HTMLElement>("[data-chosen] > button")!.focus({ preventScroll: true });
  }, [chosen]);

  useEffect(() => {
    const box = root.current!;
    const wide = matchMedia(WIDE);
    const step = (by: number) => choose((n) => Math.min(total - 1, Math.max(0, n + by)));

    const show = (hash: string) => {
      const group = groups.find(({ id }) => `#${id}` === hash);
      if (group) choose((n) => (groupOf(n) === group ? n : group.first));
    };
    const onHash = () => show(location.hash);
    const onLink = (event: MouseEvent) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      if (link) show(link.hash);
    };
    const onKey = (event: KeyboardEvent) => {
      const by = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      const { top, bottom } = box.getBoundingClientRect();
      const middle = window.innerHeight / 2;
      if (!by || !wide.matches || event.altKey || event.ctrlKey || event.metaKey || top > middle || bottom < middle || (event.target as Element).closest("input, textarea, dialog")) return;
      event.preventDefault();
      step(by);
    };

    // One push sideways on a trackpad moves one item, however long it coasts.
    let pushed = 0;
    let done = false;
    let last = 0;
    const onWheel = (event: WheelEvent) => {
      if (!wide.matches || event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      if (event.timeStamp - last > 110) {
        pushed = 0;
        done = false;
      }
      last = event.timeStamp;
      pushed += event.deltaX;
      if (done || Math.abs(pushed) < 30) return;
      done = true;
      step(Math.sign(pushed));
    };

    // The first picture and the train come in when the screen first comes up.
    let arrive: IntersectionObserver | undefined;
    if (!still() && box.getBoundingClientRect().top > window.innerHeight * 0.6) {
      box.dataset.away = "";
      arrive = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          arrive!.disconnect();
          delete box.dataset.away;
        },
        { threshold: 0.3 },
      );
      arrive.observe(box);
    }

    onHash();
    box.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("popstate", onHash);
    window.addEventListener("keydown", onKey);
    document.addEventListener("click", onLink);
    return () => {
      arrive?.disconnect();
      box.removeEventListener("wheel", onWheel);
      window.removeEventListener("popstate", onHash);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onLink);
    };
  }, []);

  return (
    <div ref={root} data-screen data-work={groupOf(chosen).id} className={styles.work} style={{ "--chosen": chosen, "--total": total, "--city-at": placeOf(chosen) } as CSSProperties}>
      <div className={styles.city}>
        <Cities />
      </div>
      {groups.map(({ id, title, items, first }) => (
        <section key={id} id={id} className={styles.group} style={{ "--first": first, "--count": items.length } as CSSProperties}>
          <h2>{title}</h2>
          <div className={styles.line}>
            <span className={styles.track} aria-hidden="true">
              <span className={styles.train}>
                <i />
                <i />
                <i />
              </span>
            </span>
            <ul>
              {items.map((item, i) => (
                <Entry key={item.title} item={item} n={first + i} chosen={first + i === chosen} choose={choose} />
              ))}
            </ul>
          </div>
        </section>
      ))}
    </div>
  );
}

function Entry({ item: { when, title, short, image, explain, place, facts, links }, n, chosen, choose }: { item: Item; n: number; chosen: boolean; choose: (n: number) => void }) {
  // Without decoding="sync" Safari can leave the small picture empty while the large one waits outside the frame.
  return (
    <li className={styles.entry} data-chosen={chosen || undefined} style={{ "--n": n } as CSSProperties}>
      <button type="button" className={styles.stop} aria-pressed={chosen} onClick={() => choose(n)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image.src} alt="" loading="lazy" decoding="sync" draggable={false} data-whole={image.whole} style={{ objectPosition: image.keep }} />
        <span className={styles.name}>
          <span className={styles.when}>{when}</span>
          {short}
        </span>
      </button>
      <div className={styles.picture} data-explained={explain ? "" : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image.src} alt={image.alt} loading="lazy" decoding="sync" draggable={false} data-whole={image.whole} data-top={image.top} />
        {explain && <Explain {...explain} image={image} />}
      </div>
      <div className={styles.about}>
        <p className={styles.year}>{when}</p>
        <h3>{title}</h3>
        {place && (
          <p className={styles.place}>
            {place.label && <span>{place.label} </span>}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {place.logo ? <img src={`/crests/${place.logo}`} alt={place.text} data-dark /> : <Names text={place.text} />}
          </p>
        )}
        <dl>
          {facts.map(({ label, text }) => (
            <div key={label} data-fact={label}>
              <dt className="sr-only">{label}</dt>
              <dd>
                <Names text={text} />
              </dd>
            </div>
          ))}
        </dl>
        {links.length > 0 && (
          <p className={styles.links}>
            {links.map((link) => (
              <a key={link.url} href={link.url}>
                {link.label}
              </a>
            ))}
          </p>
        )}
      </div>
    </li>
  );
}
