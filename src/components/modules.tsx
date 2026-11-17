"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Where a screen rests. One taller than the window scrolls freely from `top` to `end`. */
interface Stop {
  top: number;
  end: number;
}

/** Runs as the page is read, before it is painted. A refresh or Back is left to the browser, which returns to the same place. */
const OPEN = `{const root=document.documentElement;if(root.classList.contains("opening")){const to=location.hash&&document.getElementById(location.hash.slice(1));if(to)to.scrollIntoView();else scrollTo(0,document.getElementById("game").offsetHeight);root.classList.remove("opening")}}`;

/** The page slips down to show the game above it, waits, and drops back. In milliseconds. */
const PEEK = { after: 2400, out: 500, hold: 700, back: 600 };
const PEEKED = "game-peek";

/** A ball dropped on the floor: 0 to 1, touching 1 three times. */
function bounce(t: number) {
  if (t < 1 / 2.75) return 7.5625 * t * t;
  if (t < 2 / 2.75) return 7.5625 * (t - 1.5 / 2.75) ** 2 + 0.75;
  if (t < 2.5 / 2.75) return 7.5625 * (t - 2.25 / 2.75) ** 2 + 0.9375;
  return 7.5625 * (t - 2.625 / 2.75) ** 2 + 0.984375;
}

/**
 * The game, then the résumé, which slides over it. A visit opens on the résumé. The page moves one screen at a time: any scroll, swipe or key
 * that leaves a screen goes the whole way to the next one and holds there. Screens are marked with `data-screen`.
 */
export function Modules({ game, children }: { game: ReactNode; children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = stage.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const height = () => box.offsetHeight;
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

    /** "moving" while the page shows the game by itself, "held" when a press has stopped it. */
    let peek: "moving" | "held" | null = null;
    let timer = 0;

    const jump = (top: number) => window.scrollTo({ top, behavior: "instant" });

    const stops = (): Stop[] => {
      const last = document.documentElement.scrollHeight - window.innerHeight;
      const all = [{ top: 0, end: 0 }];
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

    const show = () => {
      const hidden = window.scrollY > height() * 0.99;
      if (box.inert !== hidden) box.inert = hidden;
    };

    const go = (top: number) => {
      peek = null;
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
        else moving = false;
      };
      frame = requestAnimationFrame(step);
    };

    const startPeek = () => {
      if (document.hidden) {
        timer = window.setTimeout(startPeek, PEEK.after);
        return;
      }
      const home = height();
      if (Math.abs(window.scrollY - home) > 2 || document.querySelector("dialog[open]")) return;
      try {
        if (sessionStorage.getItem(PEEKED)) return;
        sessionStorage.setItem(PEEKED, "1");
      } catch {
        return; // Without storage it would play on every visit to the page.
      }
      const depth = home * 0.22;
      const start = performance.now();
      let set = window.scrollY;
      peek = "moving";
      const step = (now: number) => {
        // Something else moved the page, such as the scroll bar.
        if (Math.abs(window.scrollY - set) > 2) {
          peek = null;
          return onScroll();
        }
        const time = Math.max(0, now - start);
        const t = Math.min(1, Math.max(0, (time - PEEK.out - PEEK.hold) / PEEK.back));
        const out = 1 - (1 - Math.min(1, time / PEEK.out)) ** 3;
        jump(home - depth * out * (1 - bounce(t)));
        set = window.scrollY;
        if (t < 1) frame = requestAnimationFrame(step);
        else peek = null;
      };
      frame = requestAnimationFrame(step);
    };
    /** Anything the visitor does ends the peek. True if the page was showing the game at the time. */
    const endPeek = () => {
      clearTimeout(timer);
      if (!peek) return false;
      cancelAnimationFrame(frame);
      peek = "held";
      return true;
    };
    const onPress = () => endPeek();
    // Pressed and let go without a swipe or a link: back to the résumé.
    const onRelease = () => {
      if (peek) timer = window.setTimeout(() => peek && go(height()), 80);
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
      if (endPeek()) {
        event.preventDefault();
        lastWheel = event.timeStamp;
        lastPush = Math.abs(event.deltaY);
        return go(event.deltaY < 0 ? 0 : height());
      }
      const dialog = document.querySelector("dialog[open]");
      if (dialog) {
        if (dialog.scrollHeight <= dialog.clientHeight || !dialog.contains(event.target as Element)) event.preventDefault();
        return;
      }
      if (event.ctrlKey || zoomed()) return;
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
      // The game's list of vehicles keeps the wheel, also at its end. The map beside it moves the page.
      const target = event.target as Element;
      const list = target.closest("[data-drag]") ?? target.closest(".panel")?.querySelector("[data-drag]");
      if (list) {
        const left = event.deltaY > 0 ? list.scrollHeight - list.clientHeight - list.scrollTop : list.scrollTop;
        if (left <= 1 || !list.contains(target)) event.preventDefault();
        return;
      }
      coasting = false;
      if (event.deltaY && push(event.deltaY)) event.preventDefault();
    };

    let finger: number | null = null;
    let fingerX = 0;
    const onTouchStart = (event: TouchEvent) => {
      endPeek();
      const free = !(event.target as Element).closest("[data-drag], dialog, input, textarea");
      finger = event.touches.length === 1 && free && !moving && !zoomed() ? event.touches[0].clientY : null;
      fingerX = event.touches[0].clientX;
    };
    const onTouchMove = (event: TouchEvent) => {
      if (moving && event.cancelable) return event.preventDefault();
      if (finger === null || event.touches.length !== 1) return;
      const up = finger - event.touches[0].clientY;
      // A sideways swipe belongs to the cards, for as long as the finger is down.
      const across = Math.abs(event.touches[0].clientX - fingerX);
      if (across > 6 && across > Math.abs(up) && !peek) {
        finger = null;
        return;
      }
      if (Math.abs(up) <= 6) return;
      if (peek) {
        if (event.cancelable) event.preventDefault();
        if (Math.abs(up) > 22) {
          finger = null;
          go(up < 0 ? 0 : height());
        }
        return;
      }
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
      if (endPeek()) {
        const up = event.key === "ArrowUp" || event.key === "PageUp" || event.key === "Home" || (event.key === " " && event.shiftKey);
        if (up || /^(Arrow|Page| $)/.test(event.key)) event.preventDefault();
        return go(up ? 0 : height());
      }
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as Element;
      if (target.closest("dialog, input, textarea, select, [data-drag]")) return;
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
      show();
      if (!moving && !peek) {
        const y = window.scrollY;
        const all = stops();
        const i = indexAt(all, y);
        const next = all[i + 1];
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
      if (endPeek()) return go(height());
      if (resting !== null && !moving) jump(stops()[resting].top);
    };

    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      const named = link && document.getElementById(link.hash.slice(1));
      const target = named && (named.closest<HTMLElement>("[data-screen]") ?? named);
      // The part of the game that shows is a way in.
      if (peek && !link && box.contains(event.target as Element)) go(0);
      if (!target || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      history.pushState(null, "", link.hash);
      const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      const last = document.documentElement.scrollHeight - window.innerHeight;
      go(target === box ? 0 : Math.min(last, Math.round(target.getBoundingClientRect().top + window.scrollY - margin)));
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("click", onClick);
    window.addEventListener("pointerdown", onPress, { capture: true, passive: true });
    window.addEventListener("pointerup", onRelease);
    window.addEventListener("pointercancel", onRelease);
    onScroll();
    const visit = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (visit?.type === "navigate" && !location.hash && !still.matches) timer = window.setTimeout(startPeek, PEEK.after);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      window.removeEventListener("pointerdown", onPress, { capture: true });
      window.removeEventListener("pointerup", onRelease);
      window.removeEventListener("pointercancel", onRelease);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("click", onClick);
    };
  }, []);

  return (
    <>
      <div ref={stage} id="game" className="stage sticky top-0 h-svh overflow-hidden bg-ink outline-none">
        {game}
      </div>
      <div className="relative z-10 bg-white">{children}</div>
      <script dangerouslySetInnerHTML={{ __html: OPEN }} />
    </>
  );
}
