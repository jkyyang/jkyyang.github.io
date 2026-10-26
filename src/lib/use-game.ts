import { useEffect, useRef, type RefObject } from "react";
import { vehicleById } from "@/data/vehicles";
import { HOURS_PER_SECOND, type Service, type Trip } from "./game";
import { covered, pointAt, type Track } from "./track";

const CARS = 4; // a locomotive and three coaches
const SPACING = 25;
const DWELL = 1.6; // seconds at each end
/** How fast each scenery layer passes, in pixels per second for a strip 120 pixels high. */
const LAYERS: Record<string, number> = { far: 12, near: 70, track: 220, clouds: 34 };

interface Run {
  /** Hours since leaving. Below 0 the vehicle is still waiting. */
  hours: number;
  back: boolean;
  done?: boolean;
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

/** Runs every vehicle on the map, and the scenery, from one clock. Calls `onArrive` when a job is done. */
export function useGame(
  root: RefObject<HTMLElement | null>,
  services: Service[],
  trips: Map<number, Trip>,
  running: boolean,
  size: number,
  onArrive: (service: Service, trip: Trip) => void,
) {
  const state = useRef({ services, trips, running, size, onArrive });
  const runs = useRef(new Map<number, Run>());
  const scroll = useRef<Record<string, number>>({});
  const redraw = useRef<() => void>(undefined);

  useEffect(() => {
    state.current = { services, trips, running, size, onArrive };
    redraw.current?.();
  });

  useEffect(() => {
    const host = root.current;
    if (!host) return;

    const step = (seconds: number) => {
      const now = state.current;
      for (const service of now.services) {
        const trip = now.trips.get(service.id);
        if (!trip) continue;
        let run = runs.current.get(service.id);
        if (!run) {
          run = { hours: (service.head ?? 0) * trip.hours, back: false };
          runs.current.set(service.id, run);
        }
        run.hours += seconds * HOURS_PER_SECOND;
        if (service.job && run.hours >= trip.hours && !run.done) {
          run.done = true;
          now.onArrive(service, trip);
        }
        if (!service.job && run.hours > trip.hours + DWELL * HOURS_PER_SECOND) {
          run.hours = 0;
          run.back = !run.back;
        }
        const group = host.querySelector(`[data-service="${service.id}"]`);
        if (!group?.children.length) continue;
        const move = vehicleById(service.vehicle).kind === "train" ? moveTrain : movePlane;
        move(group, trip.track, covered(run.hours / trip.hours), run.back, now.size);
      }

      host.querySelectorAll<HTMLElement>("[data-layer]").forEach((layer) => {
        const name = layer.dataset.layer!;
        const tile = layer.clientHeight * 8; // every tile is 1600 by 200
        const passed = (scroll.current[name] ?? 0) + (LAYERS[name] * seconds * layer.clientHeight) / 120;
        scroll.current[name] = passed % tile;
        layer.style.transform = `translate3d(${-scroll.current[name]}px,0,0)`;
      });
    };
    redraw.current = () => step(0);
    step(0);

    let frame = 0;
    let before = 0;
    const tick = (time: number) => {
      // A tab that was hidden comes back with a long gap. Don't jump ahead.
      const seconds = Math.max(0, Math.min(0.05, (time - before) / 1000));
      before = time;
      if (state.current.running) step(seconds);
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
