"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { leave } from "@/components/leave";
import { calm } from "@/lib/motion";

/** Where a screen rests. One taller than the window scrolls freely from `top` to `end`. */
interface Stop {
  top: number;
  end: number;
}

/**
 * The résumé, and the game, which lies over it once opened. Only a link to `#game` opens the game, never a scroll.
 * Escape and Back close it.
 * With a wheel or keys the résumé moves one screen at a time: a scroll that leaves a screen goes the whole way to the next one and holds there.
 * Under a finger it scrolls freely.
 * Screens are marked with `data-screen`.
 */
export function Modules({ game, children }: { game: ReactNode; children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const resume = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = stage.current!;
    const height = () => box.offsetHeight;
    const playing = () => "open" in box.dataset;
    let frame = 0;
    let moving = false;
    // A trackpad keeps sending wheel events after the fingers lift. They must not carry on into the next screen.
    let coasting = false;
    let lastWheel = 0;
    let lastPush = 0;
    let before = window.scrollY;
    let heldAt = -1000;
    /** The screen the page rests on, to return to when the window changes size. */
    let resting: number | null = null;
    let touched = window.matchMedia("(pointer: coarse)").matches;
    let width = window.innerWidth;
    /** The visitor has moved the page. Until then only the browser has, to restore its place after a refresh. */
    let used = false;

    const jump = (top: number) => window.scrollTo({ top, behavior: "instant" });

    const stops = (): Stop[] => {
      const last = document.documentElement.scrollHeight - window.innerHeight;
      const all: Stop[] = [];
      for (const screen of document.querySelectorAll<HTMLElement>("[data-screen]")) {
        const { scrollMarginTop, marginBottom } = getComputedStyle(screen);
        const margin = parseFloat(scrollMarginTop) || 0;
        const top = Math.round(screen.getBoundingClientRect().top + window.scrollY - margin);
        // With all its fields open, About is longer by a margin on phones and tablets.
        const extra = screen.offsetHeight + parseFloat(marginBottom) + margin - height();
        all.push({ top: Math.min(last, top), end: Math.min(last, extra > 24 ? top + extra : top) });
      }
      return all;
    };
    /** The screen at y, or the one just left on the way down. */
    const indexAt = (all: Stop[], y: number) => Math.max(0, all.findLastIndex((stop) => stop.top <= y + 1));

    /** Lays the game over the résumé, or takes it away. */
    const play = (open: boolean) => {
      if (!open) document.documentElement.removeAttribute("data-first");
      if (open === playing()) return;
      box.toggleAttribute("data-open", open);
      box.inert = !open;
      resume.current!.inert = open;
      document.documentElement.classList.toggle("playing", open);
      window.dispatchEvent(new Event("game"));
    };

    const go = (top: number) => {
      cancelAnimationFrame(frame);
      const from = window.scrollY;
      const far = Math.abs(top - from) / height();
      coasting = true;
      if (calm() || far < 0.002) {
        moving = false;
        return jump(top);
      }
      moving = true;
      const time = Math.min(900, 520 + 110 * far);
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / time));
        // Leaves at once and settles gently, like a damped spring that doesn't swing back.
        jump(from + (top - from) * (1 - (1 - t) ** 4));
        if (t < 1) frame = requestAnimationFrame(step);
        else {
          moving = false;
          // The last steps are under a pixel, so the browser may not report them.
          onScroll();
        }
      };
      frame = requestAnimationFrame(step);
    };

    /** Moves by `by` pixels if that crosses the edge of a screen. False leaves the move to the browser. */
    const push = (by: number) => {
      const all = stops();
      const y = window.scrollY;
      const i = indexAt(all, y);
      const { top, end } = all[i];
      const edge = by > 0 ? end : top;
      if (by > 0 ? y + by <= end : y + by >= top) return false;
      if (by > 0 ? y < end - 1 : y > top + 1) {
        // Still inside a tall screen: stop at its edge first.
        jump(edge);
        coasting = true;
        return true;
      }
      const next = by > 0 ? all[i + 1]?.top : all[i - 1]?.end;
      if (next === undefined) return false;
      go(next);
      return true;
    };

    let sideways = false;
    const zoomed = () => (window.visualViewport?.scale ?? 1) > 1.05;

    const onUse = () => {
      used = true;
    };

    const onWheel = (event: WheelEvent) => {
      if (playing() || event.ctrlKey || zoomed()) return;
      touched = false;
      // A push that starts sideways stays with the cards until it ends, however it bends.
      const same = event.timeStamp - lastWheel < 110;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? !same || sideways || !coasting : same && sideways) {
        sideways = true;
        lastWheel = event.timeStamp;
        return;
      }
      sideways = false;
      const force = Math.abs(event.deltaY);
      const pause = event.timeStamp - lastWheel;
      const fresh = pause > 110 || force > lastPush * 1.6 + 12;
      lastWheel = event.timeStamp;
      lastPush = force;
      if (moving || (coasting && !fresh)) return event.preventDefault();
      coasting = false;
      // Over a message longer than its field the wheel scrolls only the message.
      const field = (event.target as Element).closest("textarea");
      if (field && field.scrollHeight > field.clientHeight) {
        const left = event.deltaY > 0 ? field.scrollHeight - field.clientHeight - field.scrollTop : field.scrollTop;
        if (left < 1) event.preventDefault();
        return;
      }
      if (event.deltaY && push(event.deltaY)) event.preventDefault();
    };

    // A finger moves the page itself. Phones coast on their own, and a script that moves the page meanwhile makes it shake.
    const onTouch = () => {
      touched = true;
      if (!moving) return;
      cancelAnimationFrame(frame);
      moving = false;
    };

    const onKey = (event: KeyboardEvent) => {
      // Something on the page has used the key already, like the sky's edge.
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (playing()) {
        // In a name being typed, Escape can also drop a half-written character. During a round it pauses first, and held down it does no more.
        if (event.key === "Escape" && !event.repeat && !event.isComposing) leave();
        return;
      }
      const target = event.target as Element;
      if (target.closest("input, textarea")) return;
      const space = event.key === " " && !target.closest("button, a");
      const page = height() * 0.85;
      const by =
        event.key === "ArrowDown" ? 40
        : event.key === "ArrowUp" ? -40
        : event.key === "PageDown" || (space && !event.shiftKey) ? page
        : event.key === "PageUp" || space ? -page
        : 0;
      if (by) touched = false;
      if (by && (moving || push(by))) event.preventDefault();
    };

    // The scroll bar and the Tab key can still stop between two screens.
    const onScroll = () => {
      if (!moving) {
        const y = window.scrollY;
        const all = stops();
        const i = indexAt(all, y);
        const next = all[i + 1];
        // After a refresh the browser stops a little off a screen.
        if (!used && !touched && next && y > all[i].end + 1 && y < next.top - 1) return jump(next.top - y < y - all[i].end ? next.top : all[i].end);
        if (!touched && next && y > all[i].end + 1 && y < next.top - 1) {
          const down = y > before;
          const edge = down ? all[i].end : next.top;
          const wasInside = down ? before < edge - 1 && before >= all[i].top : before > edge + 1 && before <= next.end;
          if (wasInside || performance.now() - heldAt < 250) {
            heldAt = performance.now();
            jump(edge);
          } else go(down ? next.top : all[i].end);
        }
        resting = Math.abs(window.scrollY - all[i].top) < 2 ? i : null;
      }
      before = window.scrollY;
    };

    const onResize = () => {
      // A phone's address bar comes and goes while the page scrolls. Only a turned phone counts.
      const turned = window.innerWidth !== width;
      width = window.innerWidth;
      if (touched && !turned) return;
      if (resting !== null && !moving) jump(stops()[resting].top);
    };

    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      const named = link && document.getElementById(link.hash.slice(1));
      const screen = named?.closest<HTMLElement>("[data-screen]");
      // A part far down a tall screen, as Publications on a phone, is gone to itself.
      const deep = named && screen && named.getBoundingClientRect().top - screen.getBoundingClientRect().top > height() * 0.7 && screen.offsetHeight > height() * 1.2;
      const target = deep ? named : (screen ?? named);
      if (!link || !target || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      // Going back to the résumé takes the game's place in the history. Otherwise Back would lead into the game again, and never off the page.
      history[playing() ? "replaceState" : "pushState"](null, "", link.hash);
      play(target === box);
      if (target === box) return box.focus({ preventScroll: true });
      const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      const last = document.documentElement.scrollHeight - window.innerHeight;
      go(Math.min(last, Math.round(target.getBoundingClientRect().top + window.scrollY - margin)));
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    };

    const onHistory = () => play(location.hash === "#game");

    const uses = ["wheel", "keydown", "pointerdown", "click"];
    for (const use of uses) window.addEventListener(use, onUse, { capture: true, passive: true });
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    // The timeline takes its new height a moment after the window.
    const size = new ResizeObserver(onResize);
    size.observe(resume.current!);
    window.addEventListener("popstate", onHistory);
    document.addEventListener("click", onClick);
    onHistory();
    // The game was there from the first paint. Its edge moves again once it has settled.
    const settled = window.setTimeout(() => document.documentElement.removeAttribute("data-first"), 700);
    onScroll();
    return () => {
      play(false);
      clearTimeout(settled);
      window.removeEventListener("popstate", onHistory);
      cancelAnimationFrame(frame);
      for (const use of uses) window.removeEventListener(use, onUse, { capture: true });
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      size.disconnect();
      document.removeEventListener("click", onClick);
    };
  }, []);

  return (
    <>
      <div ref={resume}>{children}</div>
      <div ref={stage} id="game" tabIndex={-1} inert className="stage bg-ink outline-none">
        {game}
      </div>
    </>
  );
}
