import { useEffect, useRef, type RefObject } from "react";
import { vehicleById } from "@/data/vehicles";
import { HOURS_PER_SECOND, tripKey, type Service, type Trip } from "./game";
import { covered, pointAt, speedAt, type Track } from "./track";

const CARS = 4; // a locomotive and three coaches
const SPACING = 25;
const DWELL = 1.6; // seconds at each end
const START_HOUR = 8;
/** How fast each scenery layer passes, in pixels per second at cruising speed. */
const LAYERS: Record<string, number> = { far: 14, near: 90, track: 300, clouds: 36 };

interface Run {
  key: string;
  /** Hours since leaving. Below 0 the vehicle is still waiting. */
  hours: number;
  back: boolean;
}

function place(node: Element, track: Track, at: number, back: boolean, size: number, extra = "") {
  const d = back ? track.length - at : at;
  const ahead = back ? -7 : 7;
  const [x, y] = pointAt(track, d);
  const [ax, ay] = pointAt(track, d + ahead);
  const [bx, by] = pointAt(track, d - ahead);
  const angle = (Math.atan2(ay - by, ax - bx) * 180) / Math.PI;
  node.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) ${extra}rotate(${angle.toFixed(1)}) scale(${size.toFixed(3)})`);
}

function moveTrain(group: Element, track: Track, share: number, back: boolean, size: number) {
  const spacing = SPACING * size;
  const lead = share * (track.length + CARS * spacing);
  for (let i = 0; i < CARS; i++) {
    // Cars come out of the first station one by one, and go into the last one the same way.
    const at = lead - i * spacing;
    const out = Math.max(0, Math.min(1, at / 12, (track.length - at) / 12));
    place(group.children[i], track, at, back, size * out);
  }
}

function movePlane(group: Element, track: Track, share: number, back: boolean, size: number) {
  const height = Math.min(1, share / 0.18, (1 - share) / 0.18);
  const lift = height * height * (3 - 2 * height);
  const scale = size * (0.5 + 0.25 * lift);
  const at = share * track.length;
  place(group.children[0], track, at, back, scale * 0.92, `translate(${10 * lift} ${20 * lift}) `);
  place(group.children[1], track, at, back, scale);
}

/** Runs every vehicle on the map, the journey line and the scenery from one clock. */
export function useGame(
  root: RefObject<HTMLElement | null>,
  services: Service[],
  trips: Map<number, Trip>,
  active: number,
  pace: number,
  size: number,
) {
  const state = useRef({ services, trips, active, pace, size });
  const runs = useRef(new Map<number, Run>());
  const clock = useRef(START_HOUR);
  const scroll = useRef<Record<string, number>>({});
  const redraw = useRef<() => void>(undefined);

  useEffect(() => {
    state.current = { services, trips, active, pace, size };
    redraw.current?.();
  }, [services, trips, active, pace, size]);

  useEffect(() => {
    const host = root.current;
    if (!host) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");

    const step = (seconds: number) => {
      const now = state.current;
      clock.current += seconds * HOURS_PER_SECOND;
      let speed = 0;

      for (const service of now.services) {
        const trip = now.trips.get(service.id);
        if (!trip) continue;
        const key = `${service.vehicle}|${tripKey(service)}`;
        let run = runs.current.get(service.id);
        if (run?.key !== key) {
          // A new trip waits for its line to be drawn. With motion off, show it on the way instead.
          const head = service.head || (still.matches ? 0.45 : 0);
          run = { key, hours: head ? head * trip.hours : -1.2 * HOURS_PER_SECOND, back: false };
          runs.current.set(service.id, run);
        }
        run.hours += seconds * HOURS_PER_SECOND;
        if (run.hours > trip.hours + DWELL * HOURS_PER_SECOND) {
          run.hours = 0;
          run.back = !run.back;
        }
        const time = run.hours / trip.hours;
        const share = covered(time);
        const group = host.querySelector(`[data-service="${service.id}"]`);
        if (group) {
          const move = vehicleById(service.vehicle).kind === "train" ? moveTrain : movePlane;
          move(group, trip.track, share, run.back, now.size);
        }
        if (service.id === now.active) {
          speed = speedAt(time);
          const along = run.back ? 1 - share : share;
          host.querySelector<HTMLElement>("[data-journey]")?.style.setProperty("--at", along.toFixed(4));
        }
      }

      host.querySelectorAll<HTMLElement>("[data-layer]").forEach((layer) => {
        const name = layer.dataset.layer!;
        const tile = layer.clientHeight * 8; // every tile is 1600 by 200
        const passed = (scroll.current[name] ?? 0) + (LAYERS[name] * speed * seconds * layer.clientHeight) / 120;
        scroll.current[name] = passed % tile;
        layer.style.transform = `translate3d(${-scroll.current[name]}px,0,0)`;
      });

      const face = host.querySelector("[data-clock]");
      const hour = Math.floor(clock.current % 24);
      const text = `Day ${Math.floor(clock.current / 24) + 1}, ${String(hour).padStart(2, "0")}:00`;
      if (face && face.textContent !== text) face.textContent = text;
    };
    redraw.current = () => step(0);
    step(0);

    let frame = 0;
    let before = 0;
    const tick = (time: number) => {
      // A tab that was hidden comes back with a long gap. Don't jump ahead.
      const seconds = Math.min(0.05, (time - before) / 1000);
      before = time;
      if (state.current.pace > 0) step(seconds * state.current.pace);
      frame = requestAnimationFrame(tick);
    };
    const watch = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) {
        before = performance.now();
        frame = requestAnimationFrame(tick);
      }
    });
    watch.observe(host);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [root]);
}
