"use client";

import { useEffect, useRef } from "react";
import { loadGame } from "@/lib/load";
import { calm, still } from "@/lib/motion";
import { isNight } from "@/lib/night";
import { tada } from "@/lib/tada";
import { playing } from "@/lib/traffic";
import styles from "./scene.module.css";

/** Where the sky begins when the page is light and when it is full, as parts of the section's width. The same numbers are in resume.module.css. */
const LIGHT = 0.5;
const FULL = 0.75;
/** Let go further than this part of the way to the left, it runs on to the game. */
const FAR = 0.5;
/** Pulled so many pixels towards the next place, it goes there when let go. */
const ENOUGH = 80;
/** The places it rests at, as a screen reader says them. */
const PLACES = ["Game", "Light", "Full"];

/**
 * Where the page meets the sky. It sets how much the page tells. At rest the page is light. Pulled towards the words' side the paper gets room
 * and the fields open one after another, up to the full page. Pulled the other way each word goes when the sky comes to it, until the game
 * opens. It follows the hand, and when let go it settles at the nearest place. A press on the knob changes light to full and back, and an arrow
 * key goes one place that way. On a phone or tablet the edge lies across, over the sky: pulled down the page gets fuller, pulled up the sky
 * rises over the words to the game.
 */
export function Edge() {
  const slider = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const knob = slider.current!;
    const section = knob.parentElement!;
    /** The place it rests at or runs to, a number in PLACES. */
    let at = 1;
    /** Pixels from the light place, towards the full one. */
    let x = 0;
    /** The game's place and the full one, in the same pixels. */
    let spots = [0, 0];
    let held: { by: number; from: number; moved: boolean; loads: boolean } | null = null;
    let opening = false;
    let greeted = false;
    /** The words know where they go: ends(). */
    let marked = false;
    let width = innerWidth;
    let speed = 0;
    let last = 0;
    let frame = 0;
    let timer = 0;

    const wide = () => matchMedia("(min-width: 1024px)").matches;
    const along = (event: PointerEvent | MouseEvent) => (wide() ? event.clientX : event.clientY);
    /** From the light place to the game's: the width of the light paper, or on a phone its height. */
    const way = () => (wide() ? section.clientWidth * LIGHT : knob.offsetTop + knob.offsetHeight / 2);
    /** Marks where on the way to the game the sky comes to each word: resume.module.css lets the word go just before. */
    function ends() {
      marked = true;
      const box = section.getBoundingClientRect();
      const light = way();
      const range = document.createRange();
      for (const word of section.querySelectorAll<HTMLElement>("[data-word]")) {
        const whole = word.closest<HTMLElement>("li, a, h1, p")!;
        // An open field is as wide as what is in it.
        range.selectNodeContents(whole.hasAttribute("data-shown") ? whole : word);
        const { right, bottom } = range.getBoundingClientRect();
        // Beside the sky the arrow on the sign rides in front of it, so the sign's words have to end before that. Over a rising sky the knob does.
        const end = wide() ? right - box.left + (parseFloat(word.dataset.word!) || 8) : bottom - box.top + 28;
        whole.style.setProperty("--end", Math.max(0.01, 1 - end / light).toFixed(4));
      }
    }

    const spot = () => [spots[0], 0, spots[1]][at];

    function place(to: number) {
      x = to;
      const more = Math.min(1, Math.max(0, x / spots[1]));
      const less = Math.min(1, Math.max(0, x / spots[0]));
      section.style.setProperty("--more", more.toFixed(4));
      section.style.setProperty("--less", less.toFixed(4));
      if (wide()) section.style.setProperty("--edge", `${(section.clientWidth * LIGHT + x).toFixed(1)}px`);
      else section.style.setProperty("--up", `${Math.max(0, -x).toFixed(1)}px`);
      // The row has opened into fields, and the last field has come: fields.module.css.
      section.toggleAttribute("data-open", more > 0.19);
      section.toggleAttribute("data-all", more > 0.75);
      knob.toggleAttribute("data-far", less > FAR);
      // Measured when the edge passes the light place, where every word stands as it will be met.
      if (less > 0 && !marked) ends();
    }

    /** Takes the edge into the hand or onto its way. From here on the styles follow --more and --less. */
    function start() {
      cancelAnimationFrame(frame);
      if ("moving" in section.dataset) return;
      section.dataset.moving = "";
      // A phone's page has grown by now. Its edge goes that far in four fifths of the way, as in resume.module.css.
      marked = false;
      spots = [-way(), wide() ? section.clientWidth * (FULL - LIGHT) : parseFloat(getComputedStyle(section).marginBottom) * 1.25];
      place(spot());
    }

    function say() {
      knob.setAttribute("aria-valuenow", String(at));
      knob.setAttribute("aria-valuetext", PLACES[at]);
    }

    /** At rest the styles hold the place by themselves, at any size of the window. */
    function rest() {
      cancelAnimationFrame(frame);
      for (const name of ["--edge", "--up", "--more", "--less"]) section.style.removeProperty(name);
      delete section.dataset.moving;
      section.dataset.at = PLACES[at].toLowerCase();
      section.toggleAttribute("data-open", at === 2);
      section.toggleAttribute("data-all", at === 2);
      knob.removeAttribute("data-far");
      knob.setAttribute("aria-orientation", wide() ? "horizontal" : "vertical");
      say();
      speed = 0;
      // On the full page every field is open: fields.tsx.
      section.dispatchEvent(new CustomEvent("density", { detail: PLACES[at] }));
    }

    /** A soft spring to its place, or a run over the rest of the words when the game opens. */
    function step(now: number) {
      const seconds = Math.min((now - last) / 1000, 0.03);
      last = now;
      if (opening) {
        speed -= 9000 * seconds;
        place(Math.max(spots[0], x + speed * seconds));
        if (x === spots[0]) return arrive();
      } else {
        const off = spot() - x;
        speed += (off * 150 - speed * 11) * seconds;
        if (Math.abs(off) < 0.5 && Math.abs(speed) < 5) return rest();
        place(x + speed * seconds);
      }
      frame = requestAnimationFrame(step);
    }

    function go(to: number) {
      if (opening) return;
      start();
      at = Math.min(2, Math.max(0, to));
      opening = at === 0;
      held = null;
      delete knob.dataset.held;
      if (opening) {
        say();
        loadGame(isNight());
        speed = Math.min(speed, 0);
      }
      // The page closes again from its top.
      if (at === 1 && x > 0 && !wide()) scrollTo({ top: 0, behavior: calm() ? "instant" : "smooth" });
      if (calm() || still()) return opening ? arrive() : rest();
      last = performance.now();
      frame = requestAnimationFrame(step);
    }

    function arrive() {
      // The page may have been long and scrolled. Back from the game it is light, from its top.
      if (!wide()) scrollTo({ top: 0, behavior: "instant" });
      // A link, so the page turns as it does for any other.
      const game = document.createElement("a");
      game.href = "#game";
      section.append(game);
      game.click();
      game.remove();
      // Only the first time, and once the game's first dialog is there, so that it lands on top.
      if (!greeted) setTimeout(() => tada(document.querySelector("nav a")!), 100);
      greeted = true;
      // Back at the light place once the game covers the screen.
      timer = window.setTimeout(lighten, 1200);
    }

    function lighten() {
      clearTimeout(timer);
      opening = false;
      at = 1;
      rest();
    }

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0 || opening) return;
      knob.setPointerCapture(event.pointerId);
      start();
      speed = 0;
      held = { by: along(event), from: x, moved: false, loads: false };
    };
    const onMove = (event: PointerEvent) => {
      if (!held) return;
      const by = along(event) - held.by;
      if (!held.moved && Math.abs(by) < 4) return;
      held.moved = true;
      knob.dataset.held = "";
      const to = held.from + by;
      // Past the full place it gives a little and then holds.
      place(to > spots[1] ? spots[1] + 72 * Math.tanh((to - spots[1]) / 140) : Math.max(spots[0], to));
      // On the way to the game its pictures and the rail network are fetched. A pull towards the full page never asks for it.
      if (x < -4 && !held.loads) {
        held.loads = true;
        loadGame(isNight());
      }
      if (x < spots[0] + 8) go(0);
    };
    const onUp = () => {
      if (!held) return;
      // A press changes light to full and back, and never opens the game. That takes a pull, where the knob turns green first, or a key.
      if (!held.moved) return go(3 - at);
      const from = held.from;
      const enough = (way: number) => (x - from) * way > Math.min(ENOUGH, spots[1] / 3);
      if (x < spots[0] * FAR) go(0);
      else if (at === 2 ? !enough(-1) : enough(1)) go(2);
      else go(1);
    };
    // The browser can take a press away, to scroll for example.
    const onCancel = () => {
      if (held?.moved) return onUp();
      held = null;
      if (!opening) rest();
    };
    const onKey = (event: KeyboardEvent) => {
      // Down is where the page gets fuller on a phone or tablet.
      const down = wide() ? -1 : 1;
      const to = { ArrowLeft: at - 1, ArrowDown: at + down, ArrowRight: at + 1, ArrowUp: at - down, Home: 0, End: 2, Enter: 3 - at, " ": 3 - at }[event.key];
      if (to === undefined || event.metaKey || event.ctrlKey || event.altKey) return;
      event.preventDefault();
      go(to);
    };

    // A press must not leave a focus ring behind. The keyboard still gets one.
    const onPress = (event: MouseEvent) => event.preventDefault();

    // Whichever way the visitor comes back from the game, the page is light.
    const onGame = () => {
      if (!playing()) lighten();
    };
    // A phone's address bar changes only the height, also while the page moves.
    const onResize = () => {
      if (innerWidth === width) return;
      width = innerWidth;
      held = null;
      if (!opening) rest();
    };

    rest();
    knob.addEventListener("mousedown", onPress);
    knob.addEventListener("pointerdown", onDown);
    knob.addEventListener("pointermove", onMove);
    knob.addEventListener("pointerup", onUp);
    knob.addEventListener("pointercancel", onCancel);
    knob.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    window.addEventListener("game", onGame);
    return () => {
      lighten();
      knob.removeEventListener("mousedown", onPress);
      knob.removeEventListener("pointerdown", onDown);
      knob.removeEventListener("pointermove", onMove);
      knob.removeEventListener("pointerup", onUp);
      knob.removeEventListener("pointercancel", onCancel);
      knob.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("game", onGame);
    };
  }, []);

  return (
    <div ref={slider} role="slider" tabIndex={0} className={styles.edge} aria-label="Density" aria-valuemin={0} aria-valuemax={2} aria-valuenow={1} aria-valuetext={PLACES[1]}>
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" />
        <path d="M20 16l-8 8 8 8" />
        <path d="M28 16l8 8-8 8" />
      </svg>
    </div>
  );
}
