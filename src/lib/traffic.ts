import { within } from "./wait";

/** Seconds a vehicle takes to come in. */
const ARRIVAL = 2.2;
/** A plane that leaves climbs at this slope at most, and pulls up by so much with every pixel. */
const CLIMB = { slope: 0.24, bend: 0.0005 };

/** Milliseconds the next one waits outside for its picture. */
const PATIENCE = 2500;

interface Orders {
  first: string;
  /** Which vehicle follows this one. Null leaves the place empty until `to` calls one in. */
  next: (id: string) => string | null | Promise<string | null>;
  flies: (id: string) => boolean;
  /** Seconds it waits before it leaves by itself. */
  wait: number;
  /** The slope a plane rests at. Without one it hangs level and bobs a little. */
  slope?: number;
  /** The first one stands in its place already: the page's own styles bring it in, before any script runs. */
  there?: boolean;
  /** One leaves. */
  leaves?: () => void;
  /** The next one comes in. */
  comes?: () => void;
}

export const art = (id: string) => `/art/vehicles/${id}.svg`;

/**
 * One place for a vehicle: it comes in from the left, waits, leaves to the right, and the next one follows.
 * It can be tugged and springs back. A click or a push to the right sends it off.
 */
export function drive(img: HTMLImageElement, { first, next, flies, wait, slope = 0, there = false, leaves, comes }: Orders) {
  const place = img.parentElement!;
  let id = first;
  let called: string | null | undefined;
  /** The one called is still to come, and leaves as soon as it is in. */
  let passing = false;
  let state: "coming" | "waiting" | "leaving" | "away" = there ? "waiting" : "coming";
  let loading = false;
  /** The next one has to be chosen again. */
  let again = false;
  /** Nobody sees the place before `see` says so, and nothing comes in unseen. */
  let seen = false;
  let reveal = () => {};
  let hurry = false;
  let width = 0;
  let from = 0;
  let x = 0;
  let speed = 0;
  let time = 0;
  let clock = 0;
  let held: { id: number; x: number; start: number; moved: boolean } | null = null;
  let tug = 0;
  let front = 0;
  let stopped = false;
  /** A train that comes in. The browser plays it by itself, so that a busy page doesn't hold it up. */
  let glide: Animation | null = null;

  /** Takes a train out of its glide, where it is. */
  function catchUp() {
    if (!glide) return;
    x = new DOMMatrix(getComputedStyle(img).transform).e;
    glide.cancel();
    glide = null;
  }

  function measure() {
    width = place.clientWidth;
    front = img.offsetLeft + img.offsetWidth;
    // The front of a train is all that shows, so it needs only the width of the place.
    from = flies(id) ? -(img.offsetLeft + img.offsetWidth + 20) : -width;
  }

  function draw() {
    if (glide) return;
    const up = flies(id);
    // It runs level, then pulls up, along one curve with its place on it. The nose always points along the path.
    const turned = Math.min(CLIMB.slope - slope, Math.max(-slope, x * CLIMB.bend));
    const bent = turned / CLIMB.bend;
    const climb = bent * (slope + turned / 2) + (x - bent) * (slope + turned);
    const bob = slope ? 0 : Math.sin(clock * 1.1) * 6 * (1 - Math.max(0, turned) / CLIMB.slope);
    const y = up ? bob - climb : 0;
    const tilt = up ? (-Math.atan(slope + turned) * 180) / Math.PI : 0;
    img.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${tilt.toFixed(2)}deg)`;
  }

  function leave(fast = false) {
    leaves?.();
    catchUp();
    state = "leaving";
    hurry = fast;
    held = null;
    tug = 0;
  }

  /** Waits until the picture is there, but not for ever. */
  const ready = (picture: HTMLImageElement) => within(PATIENCE, picture.decode().catch(() => {}));

  async function change() {
    if (loading) return;
    state = "away";
    img.style.visibility = "hidden";
    loading = true;
    let coming: string | null = null;
    // Another one can be called, or the choice change, while one is chosen, loads or waits until somebody looks.
    do {
      again = false;
      if (called === undefined) coming = await next(id);
      else {
        coming = called;
        called = passing ? null : undefined;
        passing = false;
      }
      if (!coming || stopped || called || again) continue;
      const picture = new Image();
      picture.src = art(coming);
      await ready(picture);
      img.src = art(coming);
      img.dataset.kind = flies(coming) ? "plane" : "train";
      await ready(img);
      if (!seen && !stopped) await new Promise<void>((done) => (reveal = done));
    } while (!stopped && (called || again));
    loading = false;
    if (!coming || stopped) return;
    id = coming;
    img.style.visibility = "";
    measure();
    x = from;
    time = speed = 0;
    state = "coming";
    draw();
    if (!flies(id)) glide = img.animate({ transform: [`translateX(${from}px)`, "none"] }, { duration: ARRIVAL * 1000, easing: "cubic-bezier(.33,1,.68,1)", fill: "both" });
    comes?.();
    if (called !== undefined) leave(called !== null);
  }

  function step(seconds: number) {
    clock += seconds;
    if (state === "coming") {
      time = glide ? Number(glide.currentTime) / 1000 : time + seconds;
      const t = Math.min(1, time / ARRIVAL);
      x = from * (1 - t) ** 3;
      if (t === 1) {
        glide?.cancel();
        glide = null;
        state = "waiting";
        time = speed = 0;
      }
    } else if (state === "waiting") {
      const grip = held?.moved;
      for (let i = 0; i < 4; i++) {
        speed += (((tug - x) * (grip ? 420 : 130) - speed * (grip ? 36 : 10)) * seconds) / 4;
        x += (speed * seconds) / 4;
      }
      if (!held) time += seconds;
      if (time > wait) leave();
    } else if (state === "leaving") {
      speed = Math.min(hurry ? 5200 : 1300, Math.max(speed, 0) + (hurry ? 6000 : 420) * seconds);
      x += speed * seconds;
      // Gone when the last of it has passed the right edge.
      if (img.offsetLeft + x > width + 40) void change();
    }
    if (state !== "away") draw();
  }

  function onDown(event: PointerEvent) {
    if (event.button !== 0 || (state !== "waiting" && state !== "coming")) return;
    event.preventDefault();
    if (state === "coming") {
      catchUp();
      state = "waiting";
      speed = 0;
    }
    held = { id: event.pointerId, x: event.clientX, start: x, moved: false };
    tug = x;
  }

  function onMove(event: PointerEvent) {
    if (!held || event.pointerId !== held.id) return;
    const by = event.clientX - held.x;
    if (!held.moved && Math.abs(by) < 5) return;
    held.moved = true;
    img.dataset.held = "";
    tug = held.start + 180 * Math.tanh(by / 180);
  }

  function onUp(event: PointerEvent) {
    if (!held || event.pointerId !== held.id) return;
    const { moved } = held;
    held = null;
    tug = time = 0;
    delete img.dataset.held;
    if (event.type === "pointerup" && (!moved || speed > 600)) leave();
  }

  img.addEventListener("pointerdown", onDown);
  addEventListener("pointermove", onMove);
  addEventListener("pointerup", onUp);
  addEventListener("pointercancel", onUp);
  addEventListener("resize", measure);
  measure();
  x = there ? 0 : from;
  draw();
  return {
    step,
    /** Sends off the one that waits. The next one follows. False if none waits or somebody holds it. */
    go() {
      if (state !== "waiting" || held) return false;
      leave();
      return true;
    },
    /** Clears the place quickly and brings this one in. */
    to(vehicle: string) {
      passing = false;
      called = vehicle;
      if (state === "away") void change();
      else leave(true);
    },
    /** Sends the vehicle off and leaves the place empty. One that was called and isn't here yet comes through first. */
    depart() {
      if (called) {
        passing = true;
        return;
      }
      called = null;
      if (state !== "away") leave();
    },
    /** The next one may be another by now. If it is still outside, it is chosen again. */
    anew() {
      again = true;
    },
    /** Milliseconds until the front of one that comes in passes x, in pixels of its place. Null if none comes. */
    passes(x: number) {
      if (state !== "coming") return null;
      const t = 1 - Math.cbrt(Math.max(0, (front - x) / -from));
      return Math.max(0, Math.min(1, t) * ARRIVAL - time) * 1000;
    },
    /** The place is empty, or will be. */
    gone: () => state === "leaving" || state === "away",
    held: () => held !== null,
    /** Off the screen nothing moves. */
    see(on: boolean) {
      seen = on;
      if (on) {
        reveal();
        glide?.play();
      } else glide?.pause();
    },
    stop() {
      stopped = true;
      reveal();
      glide?.cancel();
      img.removeEventListener("pointerdown", onDown);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", onUp);
      removeEventListener("pointercancel", onUp);
      removeEventListener("resize", measure);
      img.style.transform = img.style.visibility = "";
    },
  };
}

/** The game lies over the page. A "game" event on the window tells when that changes. */
export const playing = () => document.getElementById("game")!.hasAttribute("data-open");

/**
 * Calls `step` with the seconds since the last frame, only while the element is on the screen, the tab in front and the game closed.
 * `turned` hears whenever that changes.
 */
export function whileSeen(element: Element, step: (seconds: number) => void, turned?: (seen: boolean) => void) {
  let frame = 0;
  let last = 0;
  const tick = (now: number) => {
    const seconds = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    step(seconds);
    frame = requestAnimationFrame(tick);
  };
  let near = false;
  const check = () => {
    cancelAnimationFrame(frame);
    last = 0;
    const on = near && !playing() && !document.hidden;
    if (on) frame = requestAnimationFrame(tick);
    turned?.(on);
  };
  // What lies under the bar, or touches the window's lower edge, is out of view.
  const seen = new IntersectionObserver(
    ([entry]) => {
      near = entry.isIntersecting;
      check();
    },
    { rootMargin: "-53px 0px -1px" },
  );
  seen.observe(element);
  addEventListener("game", check);
  document.addEventListener("visibilitychange", check);
  return () => {
    removeEventListener("game", check);
    document.removeEventListener("visibilitychange", check);
    seen.disconnect();
    cancelAnimationFrame(frame);
  };
}
