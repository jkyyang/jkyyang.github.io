"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Two modules: a one-screen game, and the résumé, which slides over it. Any scroll, swipe or key that leaves one
 * goes the whole way to the other. Inside the résumé, scrolling is the browser's own.
 */
export function Modules({ game, children }: { game: ReactNode; children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = stage.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const height = () => box.offsetHeight;
    let frame = 0;
    let moving = false;
    // A trackpad keeps sending wheel events after the fingers lift. They must not carry on into the next module.
    let coasting = false;
    let lastWheel = 0;
    let lastPush = 0;
    let before = window.scrollY;

    const jump = (top: number) => window.scrollTo({ top, behavior: "instant" });

    const show = () => {
      const share = Math.min(1, window.scrollY / height());
      box.inert = share > 0.99;
      if (!still.matches) inner.current!.style.transform = `scale(${1 - 0.07 * share})`;
      box.style.setProperty("--dim", String(0.55 * share));
    };

    const go = (top: number) => {
      cancelAnimationFrame(frame);
      const from = window.scrollY;
      const far = Math.abs(top - from) / height();
      if (still.matches || far < 0.002) return jump(top);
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
          coasting = true;
        }
      };
      frame = requestAnimationFrame(step);
    };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const push = Math.abs(event.deltaY);
      const pause = event.timeStamp - lastWheel;
      const fresh = pause > 110 || push > lastPush * 1.6 + 12;
      lastWheel = event.timeStamp;
      lastPush = push;
      if (moving) return event.preventDefault();
      if (coasting && !fresh) return event.preventDefault();
      coasting = false;

      const [y, h] = [window.scrollY, height()];
      const down = event.deltaY > 0;
      if (y < h - 1) {
        event.preventDefault();
        if (down || y > 0) go(down ? h : 0);
      } else if (!down && y <= h + 1) {
        event.preventDefault();
        go(0);
      } else if (!down && y + event.deltaY < h) {
        // Coming up fast through the résumé: stop at its top first.
        event.preventDefault();
        jump(h);
        coasting = true;
      }
    };

    let finger: number | null = null;
    const onTouchStart = (event: TouchEvent) => {
      const edge = window.scrollY <= height() + 1;
      finger = event.touches.length === 1 && edge && !moving ? event.touches[0].clientY : null;
    };
    const onTouchMove = (event: TouchEvent) => {
      if (moving && event.cancelable) return event.preventDefault();
      if (finger === null || event.touches.length !== 1) return;
      const up = finger - event.touches[0].clientY;
      const inGame = window.scrollY < height() - 1;
      if (inGame ? Math.abs(up) > 6 : up < -6) {
        if (event.cancelable) event.preventDefault();
        if (inGame ? up > 22 : up < -22) {
          finger = null;
          go(inGame ? height() : 0);
        }
      } else if (!inGame && up > 6) finger = null;
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const busy = (event.target as Element).closest("button, input, textarea, select, a");
      const [y, h] = [window.scrollY, height()];
      const down = ["ArrowDown", "PageDown"].includes(event.key) || (event.key === " " && !event.shiftKey && !busy);
      const up = ["ArrowUp", "PageUp"].includes(event.key) || (event.key === " " && event.shiftKey && !busy);
      if ((down && y < h - 1) || (up && y > 0 && y <= h + 1)) {
        event.preventDefault();
        if (!moving) go(down ? h : 0);
      }
    };

    // Dragging the scroll bar, or a phone's own coasting, can still stop between the two.
    const onScroll = () => {
      const [y, h] = [window.scrollY, height()];
      if (!moving && y > 1 && y < h - 1) {
        if (before >= h - 1) jump(h);
        else go(h);
      }
      before = window.scrollY;
      show();
    };

    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      const target = link && document.getElementById(link.hash.slice(1));
      if (!target || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      history.pushState(null, "", link.hash);
      const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      const top = target === box ? 0 : target.getBoundingClientRect().top + window.scrollY - margin;
      go(target === box ? 0 : Math.max(height(), top));
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", onClick);
    show();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClick);
    };
  }, []);

  return (
    <>
      <div ref={stage} id="game" className="stage sticky top-0 h-svh overflow-hidden bg-ink outline-none">
        <div ref={inner} className="h-full">
          {game}
        </div>
      </div>
      <div className="relative z-10 bg-white">{children}</div>
    </>
  );
}
