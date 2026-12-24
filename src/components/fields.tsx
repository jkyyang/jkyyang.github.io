"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { aboutMe } from "@/data/aboutme";
import { Discord } from "./discord";
import styles from "./fields.module.css";

/**
 * One quiet row: the five kinds of skill, and his free time last. At rest only the names of the fields stand there, each with a small arrow. A
 * mouse that points at a name shows what is in it until it leaves. A press or a tap keeps it open, and a second one, or Escape, closes it. One
 * at a time. Pulling the sky's edge opens them all, side by side: edge.tsx sets how far, and the styles do the rest. Every word is always in
 * the page. On paper, or without scripts, all of them stand open as a list.
 */
export function Fields() {
  const root = useRef<HTMLFieldSetElement>(null);
  /** The field under the mouse, and the one a press has opened. */
  const [pointed, setPointed] = useState<number | null>(null);
  const [kept, setKept] = useState<number | null>(null);
  /** The page is full, so all of them are open. */
  const [full, setFull] = useState(false);
  const open = pointed ?? kept;

  function close() {
    setPointed(null);
    setKept(null);
  }

  useEffect(() => {
    const section = root.current!.closest("section")!;
    const onDensity = (event: Event) => {
      const all = (event as CustomEvent<string>).detail === "Full";
      setFull(all);
      // Back from the full page, it is light again.
      if (all) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    section.addEventListener("density", onDensity);
    addEventListener("game", close);
    addEventListener("keydown", onKey);
    return () => {
      section.removeEventListener("density", onDensity);
      removeEventListener("game", close);
      removeEventListener("keydown", onKey);
    };
  }, []);

  const fields = [
    ...aboutMe.skills.map(({ label, text }) => ({
      label,
      content: text.split(", ").map((name, i) => (
        <li key={name}>
          {i > 0 && <i>, </i>}
          {name}
        </li>
      )),
    })),
    {
      label: "Off duty",
      content: (
        <>
          <li>
            {aboutMe.offDuty.map(({ name, logo }) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={name} src={logo} alt={name} />
            ))}
          </li>
          <li>
            <a href={aboutMe.steam}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/art/links/steam.svg" alt="" data-dark />
              Steam
            </a>
          </li>
          <li>
            <Discord name={aboutMe.discord} />
          </li>
        </>
      ),
    },
  ];

  return (
    <fieldset ref={root}>
      <legend className="sr-only">Skills</legend>
      <ul className={styles.fields}>
        {fields.map(({ label, content }, column) => (
          <li
            key={label}
            data-shown={open === column || undefined}
            style={{ "--column": column } as CSSProperties}
            onPointerEnter={({ pointerType }) => pointerType === "mouse" && !full && setPointed(column)}
            onPointerLeave={() => setPointed(null)}
          >
            <button
              type="button"
              data-word
              className={styles.name}
              aria-expanded={full || open === column}
              onClick={() => {
                if (full) return;
                setPointed(null);
                setKept(kept === column ? null : column);
              }}
            >
              {label}
              <svg viewBox="0 0 10 10" aria-hidden="true">
                <path d="M1.5 3.5L5 7L8.5 3.5" />
              </svg>
            </button>
            <ul>{content}</ul>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}
