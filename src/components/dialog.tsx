"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { leave } from "@/components/leave";

/** A dialog over the game. The Escape key, or Back on a phone, closes it and leads to the résumé. The heading takes the focus. */
export function Dialog({ title, children }: { title: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const box = dialog.current!;
    box.showModal();
    box.querySelector("h2")!.focus();
    // A phone's keyboard covers the page without changing its size. The dialog keeps to the part in view.
    const view = window.visualViewport;
    if (!view) return;
    const fit = () => {
      if (view.scale > 1.05) return;
      box.style.setProperty("--from", `${view.offsetTop}px`);
      box.style.setProperty("--seen", `${view.height}px`);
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
    <dialog ref={dialog} className="finish" aria-labelledby="dialog-title" onClose={leave}>
      <h2 id="dialog-title" tabIndex={-1} className="tabular-nums outline-none">
        {title}
      </h2>
      {children}
    </dialog>
  );
}
