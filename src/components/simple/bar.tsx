"use client";

import { useEffect, useRef } from "react";
import styles from "./simple.module.css";

const parts = [
  { label: "Jack Yang", short: "Jack", id: "about" },
  { label: "Experience", id: "experience" },
  { label: "Projects", id: "projects" },
  { label: "Papers", id: "papers" },
  { label: "Contact", id: "contact" },
];

/** Five words, and one stroke that slides under the part in view. */
export function Bar() {
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    const bar = nav.current!;
    const links = [...bar.querySelectorAll("a")];
    const sections = parts.map(({ id }) => document.getElementById(id)!);
    let frame = 0;
    const mark = () => {
      frame = 0;
      const end = scrollY >= document.documentElement.scrollHeight - innerHeight - 2;
      const now = end ? links.length - 1 : Math.max(0, sections.findLastIndex((section) => section.getBoundingClientRect().top <= innerHeight * 0.4));
      links.forEach((link, i) => (i === now ? link.setAttribute("aria-current", "true") : link.removeAttribute("aria-current")));
      bar.style.setProperty("--from", `${links[now].offsetLeft}px`);
      bar.style.setProperty("--wide", String(links[now].offsetWidth));
    };
    const queue = () => (frame ||= requestAnimationFrame(mark));
    const size = new ResizeObserver(queue);
    size.observe(bar);
    size.observe(document.body);
    addEventListener("scroll", queue, { passive: true });
    void document.fonts.ready.then(queue);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      removeEventListener("scroll", queue);
    };
  }, []);

  return (
    <nav ref={nav} className={`page ${styles.bar}`} aria-label="Page">
      {parts.map(({ label, short = label, id }) => (
        <a key={id} href={`#${id}`}>
          <span className={styles.long}>{label}</span>
          <span className={styles.short}>{short}</span>
        </a>
      ))}
      <i aria-hidden="true" />
    </nav>
  );
}
