import { useCallback, useEffect, useRef, type RefObject } from "react";
import { vehicleById } from "@/data/vehicles";
import { HOURS_PER_SECOND, type Service, type Trip } from "./game";
import { covered, pointAt, type Track } from "./track";

const CARS = 4; // a locomotive and three coaches
const SPACING = 25;

interface Run {
  /** Hours since leaving. */
  hours: number;
  done?: boolean;
}

function place(node: Element, track: Track, at: number, size: number, extra = "") {
  const [x, y] = pointAt(track, at);
  const [ax, ay] = pointAt(track, at + 7);
  const [bx, by] = pointAt(track, at - 7);
  const angle = (Math.atan2(ay - by, ax - bx) * 180) / Math.PI;
  node.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) ${extra}rotate(${angle.toFixed(1)}) scale(${size.toFixed(3)})`);
}

/** What the vehicle carries rides above it, always upright. */
function carry(node: Element, track: Track, at: number, size: number, up: number) {
  const [x, y] = pointAt(track, at);
  const out = Math.max(0, Math.min(1, at / 12, (track.length - at) / 12));
  node.setAttribute("transform", `translate(${x.toFixed(2)} ${(y - up * size).toFixed(2)}) scale(${(size * out).toFixed(3)})`);
}

function moveTrain(group: Element, track: Track, share: number, size: number) {
  const spacing = SPACING * size;
  const lead = share * (track.length + CARS * spacing);
  for (let i = 0; i < CARS; i++) {
    // Cars come out of the first station one by one, and go into the last one the same way.
    const at = lead - i * spacing;
    const out = Math.max(0, Math.min(1, at / 12, (track.length - at) / 12));
    place(group.children[i], track, at, size * out);
  }
  carry(group.children[CARS], track, lead - spacing, size, 12);
}

function movePlane(group: Element, track: Track, share: number, size: number) {
  const height = Math.min(1, share / 0.18, (1 - share) / 0.18);
  const lift = height * height * (3 - 2 * height);
  const scale = size * (0.5 + 0.25 * lift);
  const at = share * track.length;
  place(group.children[0], track, at, scale * 0.92, `translate(${10 * lift} ${20 * lift}) `);
  place(group.children[1], track, at, scale);
  carry(group.children[2], track, at, size, 22);
}

/** Runs every vehicle on the map from one clock. Calls `onArrive` when an order is delivered. */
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
          run = { hours: service.hours ?? 0 };
          runs.current.set(service.id, run);
        }
        run.hours += seconds * HOURS_PER_SECOND;
        if (run.hours >= trip.hours && !run.done) {
          run.done = true;
          now.onArrive(service, trip);
        }
        const group = host.querySelector(`[data-service="${service.id}"]`);
        if (!group?.children.length) continue;
        const move = vehicleById(service.vehicle).kind === "train" ? moveTrain : movePlane;
        const share = Math.min(1, covered(run.hours / trip.hours));
        move(group, trip.track, share, now.size);
        host.querySelector(`[data-line="${service.id}"]`)?.setAttribute("stroke-dasharray", `${share.toFixed(4)} 2`);
      }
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
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [root]);

  /** How long a service has been going. */
  return useCallback((id: number) => runs.current.get(id)?.hours, []);
}
