"use client";

import { useEffect, useRef } from "react";
import { playing } from "@/lib/traffic";

/** Goes back to the résumé, as a press on the link does. */
export function leave() {
  if (playing()) document.querySelector<HTMLAnchorElement>("[data-leave]")!.click();
}

/** The way back to the résumé. It can be pressed, or pulled to the right: the game's left edge follows, as the sky's edge does on the way in. */
export function Leave() {
  const link = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const knob = link.current!;
    const stage = document.getElementById("game")!;
    let from: number | null = null;
    let pulled = false;
    let far = false;

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      knob.setPointerCapture(event.pointerId);
      from = event.clientX;
      pulled = far = false;
    };
    const onMove = (event: PointerEvent) => {
      if (from === null) return;
      const by = Math.max(0, event.clientX - from);
      if (!pulled && by < 4) return;
      pulled = true;
      far = by > stage.clientWidth / 3;
      stage.style.transition = "none";
      stage.style.clipPath = `inset(0 0 0 ${by}px)`;
      knob.toggleAttribute("data-far", far);
    };
    /** The stylesheet takes over again, and moves the edge from here to where it belongs. */
    const rest = () => {
      from = null;
      stage.style.removeProperty("transition");
      stage.style.removeProperty("clip-path");
      knob.removeAttribute("data-far");
    };
    const onUp = () => {
      if (from === null) return;
      rest();
      if (far) leave();
    };
    // The click that ends a pull isn't a press.
    const onClick = (event: MouseEvent) => {
      if (!pulled || event.detail === 0) return;
      event.preventDefault();
      event.stopPropagation();
    };

    knob.addEventListener("pointerdown", onDown);
    knob.addEventListener("pointermove", onMove);
    knob.addEventListener("pointerup", onUp);
    knob.addEventListener("pointercancel", rest);
    knob.addEventListener("click", onClick);
    return () => {
      rest();
      knob.removeEventListener("pointerdown", onDown);
      knob.removeEventListener("pointermove", onMove);
      knob.removeEventListener("pointerup", onUp);
      knob.removeEventListener("pointercancel", rest);
      knob.removeEventListener("click", onClick);
    };
  }, []);

  return (
    <a ref={link} href="#about" className="leave btn" aria-label="Résumé" data-leave draggable={false}>
      <span>Résumé</span>
      <i />
    </a>
  );
}
