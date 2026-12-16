"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Where a screen rests. One taller than the window scrolls freely from `top` to `end`. */
interface Stop {
  top: number;
  end: number;
}

/**
 * The résumé, and the game, which lies over it once opened. Only a link to `#game` opens the game, never a scroll.
 * The résumé moves one screen at a time: any scroll, swipe or key that leaves a screen goes the whole way to the next one and holds there.
 * Screens are marked with `data-screen`.
 */
export function Modules({ game, children }: { game: ReactNode; children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const resume = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = stage.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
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

    const jump = (top: number) => window.scrollTo({ top, behavior: "instant" });

    const stops = (): Stop[] => {
      const last = document.documentElement.scrollHeight - window.innerHeight;
      const all: Stop[] = [];
      for (const screen of document.querySelectorAll<HTMLElement>("[data-screen]")) {
        const margin = parseFloat(getComputedStyle(screen).scrollMarginTop) || 0;
        const top = Math.round(screen.getBoundingClientRect().top + window.scrollY - margin);
        const extra = screen.offsetHeight + margin - height();
        all.push({ top: Math.min(last, top), end: Math.min(last, extra > 24 ? top + extra : top) });
      }
      return all;
    };
    /** The screen at y, or the one just left on the way down. */
    const indexAt = (all: Stop[], y: number) => Math.max(0, all.findLastIndex((stop) => stop.top <= y + 1));

    /** Lays the game over the résumé, or takes it away. */
    const play = (open: boolean) => {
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
      if (still.matches || far < 0.002) {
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

    const onWheel = (event: WheelEvent) => {
      if (playing() || event.ctrlKey || zoomed()) return;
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
      if (event.deltaY && push(event.deltaY)) event.preventDefault();
    };

    let finger: number | null = null;
    let fingerX = 0;
    const onTouchStart = (event: TouchEvent) => {
      const free = !(event.target as Element).closest("input, textarea");
      finger = event.touches.length === 1 && free && !playing() && !moving && !zoomed() ? event.touches[0].clientY : null;
      fingerX = event.touches[0].clientX;
    };
    const onTouchMove = (event: TouchEvent) => {
      if (moving && event.cancelable) return event.preventDefault();
      if (finger === null || event.touches.length !== 1) return;
      const up = finger - event.touches[0].clientY;
      // A sideways swipe belongs to the cards, for as long as the finger is down.
      const across = Math.abs(event.touches[0].clientX - fingerX);
      if (across > 6 && across > Math.abs(up)) {
        finger = null;
        return;
      }
      if (Math.abs(up) <= 6) return;
      const all = stops();
      const i = indexAt(all, window.scrollY);
      const inside = up > 0 ? window.scrollY < all[i].end - 1 : window.scrollY > all[i].top + 1;
      if (inside || !all[up > 0 ? i + 1 : i - 1]) {
        finger = null;
        return;
      }
      if (event.cancelable) event.preventDefault();
      if (Math.abs(up) > 22) {
        finger = null;
        push(up);
      }
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (playing()) return;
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
      if (by && (moving || push(by))) event.preventDefault();
    };

    // The scroll bar, the Tab key and a phone's own coasting can still stop between two screens.
    const onScroll = () => {
      if (!moving) {
        const y = window.scrollY;
        const all = stops();
        const i = indexAt(all, y);
        const next = all[i + 1];
        // After a refresh the browser stops at a heading, a little above its screen.
        if (next && y > all[i].end + 1 && y < next.top && y >= next.top - 24) return jump(next.top);
        if (next && y > all[i].end + 1 && y < next.top - 1) {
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
      if (resting !== null && !moving) jump(stops()[resting].top);
    };

    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      const named = link && document.getElementById(link.hash.slice(1));
      const target = named && (named.closest<HTMLElement>("[data-screen]") ?? named);
      if (!target || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      history.pushState(null, "", link.hash);
      play(target === box);
      if (target === box) return box.focus({ preventScroll: true });
      const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      const last = document.documentElement.scrollHeight - window.innerHeight;
      go(Math.min(last, Math.round(target.getBoundingClientRect().top + window.scrollY - margin)));
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    };

    const onHistory = () => play(location.hash === "#game");

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    // The timeline takes its new height a moment after the window.
    const size = new ResizeObserver(onResize);
    size.observe(resume.current!);
    window.addEventListener("popstate", onHistory);
    document.addEventListener("click", onClick);
    onHistory();
    onScroll();
    return () => {
      play(false);
      window.removeEventListener("popstate", onHistory);
      cancelAnimationFrame(frame);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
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
