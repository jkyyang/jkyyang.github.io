"use client";

import { useEffect, useRef } from "react";
import { tada } from "@/lib/tada";
import styles from "./scene.module.css";

/** Where the landscape begins, as a part of the section's width. The same number is in scene.module.css. */
const HOME = 7 / 12;
/** Let go to the left of this part of the way, it runs on to the game. */
const FAR = 0.5;

/** The line between the text and the landscape. It can be pulled, and springs back. Pulled all the way to the left, the game opens. */
export function Edge() {
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const knob = button.current!;
    const section = knob.parentElement!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let held: { by: number; from: number; moved: boolean } | null = null;
    let opening = false;
    let x = 0;
    let speed = 0;
    let last = 0;
    let frame = 0;
    let timer = 0;

    const home = () => section.clientWidth * HOME;
    const place = (to: number) => {
      x = to;
      section.style.setProperty("--edge", `${x.toFixed(1)}px`);
      knob.toggleAttribute("data-far", x < home() * FAR);
    };
    const rest = () => {
      cancelAnimationFrame(frame);
      section.style.removeProperty("--edge");
      knob.removeAttribute("data-far");
      x = home();
      speed = 0;
    };

    /** A soft spring to where it belongs, or a run to the left edge when the game opens. */
    const step = (now: number) => {
      const seconds = Math.min((now - last) / 1000, 0.03);
      last = now;
      if (opening) {
        speed -= 9000 * seconds;
        place(Math.max(0, x + speed * seconds));
        if (x === 0) return arrive();
      } else {
        const off = home() - x;
        speed += (off * 150 - speed * 11) * seconds;
        if (Math.abs(off) < 0.5 && Math.abs(speed) < 5) return rest();
        place(x + speed * seconds);
      }
      frame = requestAnimationFrame(step);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      last = performance.now();
      frame = requestAnimationFrame(step);
    };
    const open = () => {
      if (opening) return;
      opening = true;
      held = null;
      delete knob.dataset.held;
      speed = Math.min(speed, 0);
      if (still.matches) arrive();
      else run();
    };
    const arrive = () => {
      tada(document.querySelector("nav a")!);
      // A link, so the page turns as it does for any other.
      const game = document.createElement("a");
      game.href = "#game";
      section.append(game);
      game.click();
      game.remove();
      // Back in its place once the game covers the screen.
      timer = window.setTimeout(() => {
        opening = false;
        rest();
      }, 1200);
    };

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0 || opening) return;
      knob.setPointerCapture(event.pointerId);
      cancelAnimationFrame(frame);
      if (!section.style.getPropertyValue("--edge")) x = home();
      speed = 0;
      held = { by: event.clientX, from: x, moved: false };
    };
    const onMove = (event: PointerEvent) => {
      if (!held) return;
      const by = event.clientX - held.by;
      if (!held.moved && Math.abs(by) < 4) return;
      held.moved = true;
      knob.dataset.held = "";
      const over = held.from + by - home();
      // To the right it gives a little and then holds.
      place(over > 0 ? home() + 72 * Math.tanh(over / 140) : Math.max(0, held.from + by));
      if (x < 8) open();
    };
    const onUp = () => {
      if (!held?.moved) return;
      held = null;
      delete knob.dataset.held;
      if (x < home() * FAR) open();
      else if (still.matches) rest();
      else run();
    };
    // A click or Enter opens the game as well. The click that ends a pull doesn't.
    const onClick = (event: MouseEvent) => {
      const pressed = event.detail === 0 || (held && !held.moved);
      held = null;
      if (!pressed) return;
      if (!section.style.getPropertyValue("--edge")) x = home();
      open();
    };
    const keep = (event: TouchEvent) => event.stopPropagation();

    knob.addEventListener("pointerdown", onDown);
    knob.addEventListener("pointermove", onMove);
    knob.addEventListener("pointerup", onUp);
    knob.addEventListener("pointercancel", onUp);
    knob.addEventListener("click", onClick);
    knob.addEventListener("touchstart", keep, { passive: true });
    window.addEventListener("resize", rest);
    return () => {
      rest();
      clearTimeout(timer);
      knob.removeEventListener("pointerdown", onDown);
      knob.removeEventListener("pointermove", onMove);
      knob.removeEventListener("pointerup", onUp);
      knob.removeEventListener("pointercancel", onUp);
      knob.removeEventListener("click", onClick);
      knob.removeEventListener("touchstart", keep);
      window.removeEventListener("resize", rest);
    };
  }, []);

  return (
    <button ref={button} type="button" className={styles.edge} aria-label="Open the game">
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" />
        <path d="M20 16l-8 8 8 8M28 16l8 8-8 8" />
      </svg>
    </button>
  );
}
