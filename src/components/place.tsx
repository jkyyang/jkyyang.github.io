"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { vars } from "@/components/bits";
import { fleet } from "@/lib/game";
import type { Layout } from "@/lib/layout";
import { calm, still } from "@/lib/motion";
import { chance } from "@/lib/terrain";

/** What stands beside the board, with its width and height and its distance from the left, or from the right if negative. */
const THINGS = [["station", 124, 34, 8], ["tree", 16, 16, 136], ["lamp", 5, 24, 156], ["terminal", 120, 24, -6], ["tower", 23, 47, -129], ["lamp", 5, 24, -159]] as const;

/** The first and the last screen: a board beside the track, while trains and planes pass. Its heading takes the focus, so a late Enter presses nothing. */
export function Place({ title, layout, night, children }: { title: string; layout: Layout; night: boolean; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const stand = useRef<HTMLDivElement>(null);
  const { u, width, height, stack } = layout;

  useEffect(() => heading.current!.focus({ preventScroll: true }), []);

  useEffect(() => {
    // A phone's keyboard covers the page without changing its size. The board keeps to the part in view.
    const view = window.visualViewport;
    if (!view) return;
    const fit = () => {
      if (view.scale > 1.05) return;
      const box = stand.current!;
      const covered = box.parentElement!.clientHeight - view.offsetTop - view.height;
      box.style.setProperty("--from", `${view.offsetTop}px`);
      box.style.setProperty("--covered", `${Math.max(0, covered)}px`);
    };
    fit();
    view.addEventListener("resize", fit);
    view.addEventListener("scroll", fit);
    return () => {
      view.removeEventListener("resize", fit);
      view.removeEventListener("scroll", fit);
    };
  }, []);

  return (
    <dialog open className="place" data-lively={!(calm() || still()) || undefined} aria-labelledby="dialog-title" style={vars({ "--wide": width })}>
      {Array.from({ length: Math.ceil(width / (night ? 7 : 70)) }, (_, i) => {
        const [x, y] = night ? [chance(i, 1) * width, chance(i, 2) * 0.7] : [(i + chance(i, 4) * 0.7) * 70, 0.04 + chance(i, 5) * 0.4];
        return <span key={i} className={night ? "star" : "cloud"} style={{ left: Math.floor(x) * u, top: Math.floor(y * height) * u }} />;
      })}
      <span className="hills" />
      {!stack &&
        THINGS.map(([name, w, h, x], i) => (
          <span key={i} className="thing" style={{ width: w * u, height: h * u, [x < 0 ? "right" : "left"]: Math.abs(x) * u, backgroundImage: `var(--f-${name})` }} />
        ))}
      <span className="ground" />
      <Passing kind="plane" />
      <Passing kind="train" />
      <div ref={stand} className="stand">
        <div className="mount">
        <div className="board" data-clear>
          <h2 ref={heading} id="dialog-title" tabIndex={-1} className="title wood outline-none">
            {title}
          </h2>
          <div className="eaves" />
          <div className="sheet">{children}</div>
        </div>
        <div className="legs">
          <span />
          <span />
        </div>
        </div>
      </div>
    </dialog>
  );
}

/** One after another, each time another one. */
function Passing({ kind }: { kind: "train" | "plane" }) {
  const [row, setRow] = useState(0);
  return <span key={row} className={`passing ${kind}`} data-vehicle={fleet[kind][row].id} style={vars({ "--row": row })} onAnimationEnd={() => setRow((row + 5) % fleet[kind].length)} />;
}
