import { useCallback, useEffect, useRef, type RefObject } from "react";
import { vehicleById } from "@/data/vehicles";
import { HOURS_PER_SECOND, type Service, type Trip } from "./game";
import { travelled } from "./pixels";
import { covered, pointAt, type Track } from "./track";

/** From the middle of a train's front to the middle of each car, in art pixels. */
const CARS = [0, 26, 51];
/** Art tilts with the line, but never stands on end. In degrees. */
const TILT = { train: 50, plane: 24 };

interface Run {
  /** Hours since leaving. */
  hours: number;
  done?: boolean;
}

/** Drawings face right. Going west they are turned over, so the wheels stay down. */
const facing = ({ xs }: Track) => (xs[xs.length - 1] < xs[0] ? -1 : 1);

/** `pixel` is one art pixel in map units. */
function place(node: Element, track: Track, at: number, pixel: number, tilt: number, scale = 1) {
  const [x, y] = pointAt(track, at);
  const [ax, ay] = pointAt(track, at + 12 * pixel);
  const [bx, by] = pointAt(track, at - 12 * pixel);
  const side = facing(track);
  const angle = (Math.atan2((ay - by) * side, Math.abs(ax - bx)) * 180) / Math.PI;
  const turn = Math.max(-tilt, Math.min(tilt, angle));
  const size = pixel * scale;
  node.setAttribute(
    "transform",
    `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turn.toFixed(1)}) scale(${(side * size).toFixed(3)} ${size.toFixed(3)})`,
  );
}

function moveTrain(group: Element, track: Track, share: number, pixel: number) {
  const cars = group.children;
  const lead = share * (track.length + CARS[cars.length - 1] * pixel);
  for (let i = 0; i < cars.length; i++) {
    // Cars come out of the first station one by one, and go into the last one the same way.
    const at = lead - CARS[i] * pixel;
    const out = Math.max(0, Math.min(1, at / 12, (track.length - at) / 12));
    place(cars[i], track, at, pixel, TILT.train, out);
  }
}

function movePlane(group: Element, track: Track, share: number, pixel: number) {
  const height = Math.min(1, share / 0.12, (1 - share) / 0.12);
  place(group.children[0], track, share * track.length, pixel, TILT.plane, 0.5 + 0.5 * height * height * (3 - 2 * height));
}

/** Runs every vehicle on the map from one clock. Calls `onArrive` when an order is delivered. */
export function useGame(
  root: RefObject<HTMLElement | null>,
  services: Service[],
  trips: Map<number, Trip>,
  running: boolean,
  /** One art pixel, in map units. */
  pixel: number,
  onArrive: (service: Service, trip: Trip) => void,
) {
  const state = useRef({ services, trips, running, pixel, onArrive });
  const runs = useRef(new Map<number, Run>());
  const redraw = useRef<() => void>(undefined);

  useEffect(() => {
    state.current = { services, trips, running, pixel, onArrive };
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
        move(group, trip.track, share, now.pixel);
        travelled(host.querySelector(`[data-line="${service.id}"]`), share);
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
