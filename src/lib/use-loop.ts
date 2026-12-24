import { useEffect, type RefObject } from "react";
import { ROUND, type Service } from "./game";
import type { Layout } from "./layout";
import type { Sheets } from "./load";
import { calm } from "./motion";
import { paintClock, paintFlights, paintMap, placeOf, type Flight } from "./paint";
import type { Round } from "./round";

/** The hours that are called the last ones. */
const LAST_HOURS = 15;

/** The parts of the screen that change with every frame. They are found once, and React leaves them alone. */
function partsOf(root: HTMLElement) {
  const find = <E extends Element>(name: string) => root.querySelector<E>(`[data-live="${name}"]`)!;
  return {
    map: find<HTMLCanvasElement>("map"),
    air: find<HTMLCanvasElement>("air"),
    time: find<HTMLElement>("time"),
    dial: find<HTMLCanvasElement>("dial"),
    hours: find<HTMLElement>("hours"),
    bars: [...root.querySelectorAll<HTMLElement>('[data-live="bar"]')],
  };
}

/** One clock for the round and everything that moves. It draws only what has changed by a pixel, and rests while the game is closed. */
export function useLoop(root: RefObject<HTMLElement | null>, round: Round, layout: Layout, sheets: Sheets | null, face: HTMLImageElement | null, night: boolean, open: boolean) {
  useEffect(() => {
    if (!open) return;
    const host = root.current!;
    const { map, air, time, dial, hours, bars } = partsOf(host);
    const [mapBrush, airBrush] = [map, air].map((canvas) => canvas.getContext("2d")!);
    mapBrush.imageSmoothingEnabled = airBrush.imageSmoothingEnabled = false;
    const { u, stack, frame } = layout;
    const seen = new WeakSet<Service>(round.out);
    let flights: Flight[] = [];
    let number = round.number;
    let drawn = "";
    let shownHour = NaN;

    const takeOff = ({ vehicle }: Service) => {
      const plane = host.querySelector(".slot.plane .vehicle");
      if (!plane || calm()) return;
      const [box, from] = [plane.getBoundingClientRect(), host.getBoundingClientRect()];
      flights.push({ vehicle, x: (box.left - from.left) / u, y: (box.top - from.top) / u, seconds: 0 });
    };

    const draw = () => {
      const left = Math.min(ROUND, Math.ceil(round.left));
      if (left !== shownHour) {
        shownHour = left;
        hours.textContent = String(left);
        const last = left <= LAST_HOURS;
        time.toggleAttribute("data-last", last);
        paintClock(dial, left, ROUND, last, stack ? null : face);
      }
      round.out.forEach((service, i) => {
        const width = `${Math.round((stack ? 22 : 32) * Math.min(1, (round.clock - service.began) / service.hours)) * u}px`;
        if (bars[i].style.width !== width) bars[i].style.width = width;
      });
      const places = round.out.map((service) => placeOf(service, round.clock, frame).at.join());
      const now = [round.version, ...places].join("|");
      if (now === drawn) return;
      drawn = now;
      paintMap(mapBrush, round, layout, sheets, night);
    };

    let request = 0;
    let before = 0;
    const tick = (now: number) => {
      // A tab that was hidden comes back with a long gap. Don't jump ahead.
      const seconds = Math.max(0, Math.min(0.05, (now - before) / 1000));
      before = now;
      round.advance(seconds);
      if (number !== round.number) {
        number = round.number;
        flights = [];
        airBrush.clearRect(0, 0, layout.width, layout.height);
      }
      for (const service of round.out) {
        if (seen.has(service)) continue;
        seen.add(service);
        if (service.vehicle.kind === "plane") takeOff(service);
      }
      draw();
      if (flights.length && sheets) {
        for (const flight of flights) flight.seconds += seconds;
        flights = paintFlights(airBrush, flights, layout, sheets, night);
      }
      request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(request);
      airBrush.clearRect(0, 0, layout.width, layout.height);
    };
  }, [root, round, layout, sheets, face, night, open]);
}
