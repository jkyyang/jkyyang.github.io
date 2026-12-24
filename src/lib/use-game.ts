import { useEffect, useRef, type RefObject } from "react";
import { vehicleById, type Vehicle } from "@/data/vehicles";
import { HOURS_PER_SECOND, ROUND, type Service, type Trip } from "./game";
import { travelled } from "./pixels";
import { covered, pointAt, type Track } from "./track";

/** From the middle of a train's front to the middle of each car, in art pixels. */
const CARS = [0, 26, 51];
/** Art tilts with the line, but never stands on end. In degrees. */
const TILT = { train: 50, plane: 24 };

/** Drawings face right. Going west they are turned over, so the wheels stay down. */
const facing = ({ xs }: Track) => (xs[xs.length - 1] < xs[0] ? -1 : 1);

/** How far a piece reaches from its middle at the steepest tilt, in art pixels. */
const HALF = { train: 18, plane: 34 };

/** `pixel` is one art pixel in map units. Near a side of the map a piece keeps whole: on a phone a plane is longer than the sea beside Halifax. */
function place(node: Element, track: Track, at: number, { pixel, sides }: Round, kind: Vehicle["kind"], scale = 1) {
  const [on, y] = pointAt(track, at);
  const [ax, ay] = pointAt(track, at + 12 * pixel);
  const [bx, by] = pointAt(track, at - 12 * pixel);
  const side = facing(track);
  const angle = (Math.atan2((ay - by) * side, Math.abs(ax - bx)) * 180) / Math.PI;
  const turn = Math.max(-TILT[kind], Math.min(TILT[kind], angle));
  const size = pixel * scale;
  const half = HALF[kind] * size;
  const x = Math.max(sides[0] + half, Math.min(sides[1] - half, on));
  node.setAttribute(
    "transform",
    `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turn.toFixed(1)}) scale(${(side * size).toFixed(3)} ${size.toFixed(3)})`,
  );
}

function moveTrain(group: Element, track: Track, share: number, round: Round) {
  const { pixel } = round;
  const cars = group.children;
  const lead = share * (track.length + CARS[cars.length - 1] * pixel);
  for (let i = 0; i < cars.length; i++) {
    // Cars come out of the first station one by one, and go into the last one the same way.
    const at = lead - CARS[i] * pixel;
    const out = Math.max(0, Math.min(1, at / 12, (track.length - at) / 12));
    place(cars[i], track, at, round, "train", out);
  }
}

function movePlane(group: Element, track: Track, share: number, round: Round) {
  const height = Math.min(1, share / 0.12, (1 - share) / 0.12);
  place(group.children[0], track, share * track.length, round, "plane", 0.5 + 0.5 * height * height * (3 - 2 * height));
}

interface Round {
  /** Hours into the round. */
  clock: RefObject<number>;
  running: boolean;
  services: Service[];
  trips: Map<number, Trip>;
  /** Hours the offers on show need. */
  offers: number[];
  /** One art pixel, in map units. */
  pixel: number;
  /** The left and right edges of the map on the screen, in map units. */
  sides: [number, number];
  onArrive: (service: Service, trip: Trip) => void;
  /** A new hour, or too few left for one of the offers. */
  onTick: () => void;
  onEnd: () => void;
}

/** Runs the round and every vehicle on the map from one clock. What arrives in the last moment still counts. */
export function useGame(root: RefObject<HTMLElement | null>, round: Round) {
  const state = useRef(round);
  const redraw = useRef<() => void>(undefined);

  useEffect(() => {
    state.current = round;
    redraw.current?.();
  });

  useEffect(() => {
    const host = root.current;
    if (!host) return;
    const done = new WeakSet<Service>();

    const step = (seconds: number) => {
      const now = state.current;
      const { clock } = now;
      const before = ROUND - clock.current;
      clock.current = Math.min(ROUND, clock.current + seconds * HOURS_PER_SECOND);
      const left = ROUND - clock.current;
      for (const service of now.services) {
        const trip = now.trips.get(service.id);
        if (!trip) continue;
        const hours = clock.current - service.began;
        if (trip.hours <= hours && !done.has(service)) {
          done.add(service);
          now.onArrive(service, trip);
        }
        const group = host.querySelector(`[data-service="${service.id}"]`);
        if (!group?.children.length) continue;
        const move = vehicleById(service.vehicle).kind === "train" ? moveTrain : movePlane;
        const share = Math.min(1, covered(hours / trip.hours));
        move(group, trip.track, share, now);
        travelled(host.querySelector(`[data-line="${service.id}"]`), share);
      }
      if (Math.ceil(left) !== Math.ceil(before) || now.offers.some((hours) => hours <= before && hours > left)) now.onTick();
      if (left === 0 && before > 0) now.onEnd();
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
}
