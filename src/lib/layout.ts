import type { Order } from "./game";
import { cellAt, trackCells, type Frame } from "./pixels";
import type { Network } from "./rail";
import type { Track } from "./track";

/** The game's screen, in art pixels. One is `u` CSS pixels, a whole number, so nothing is ever blurred. */
export interface Layout {
  u: number;
  width: number;
  height: number;
  /** The bays stand one above another, on a phone or a tall tablet. */
  stack: boolean;
  /** Room for the large planes. */
  big: boolean;
  /** A phone too narrow for the word Résumé. */
  narrow: boolean;
  /** Bays side by side that are too narrow for the clock beside the hours, and for large words. */
  tight: boolean;
  tiny: boolean;
  /** Too low for a large title. */
  low: boolean;
  /** Signs on a small map say only what is paid. */
  brief: boolean;
  /** The station's height. The map has the rest. */
  station: number;
  frame: Frame;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** Where a sign stands. `cx` and `cy` are its city, and `up` says that it stands above it. */
export interface Spot extends Box {
  up: boolean;
  cx: number;
  cy: number;
}

/** The part of the map every screen shows, in drawing units: from Vancouver to Halifax, and from Edmonton to Miami. */
const VIEW = { middle: 533, top: 215, width: 904, height: 561 };

export function layoutFor(cssWidth: number, cssHeight: number): Layout {
  const u = Math.max(2, Math.floor(Math.min(cssWidth / 640, cssHeight / 320) + 0.02));
  const [width, height] = [Math.ceil(cssWidth / u), Math.ceil(cssHeight / u)];
  const stack = cssHeight > cssWidth && cssWidth < 1000;
  const big = stack ? width >= 192 && height >= 384 : width / 3 >= 196 && height >= 270;
  // The roof, and the bays with their scene and strip. src/app/game.css has the same numbers.
  const station = 26 + (stack ? (big ? 3 * 70 : 33 * 2 + 41 + 3 * 19) + 4 : (big ? 50 : 41) + 22);
  const map = height - station;
  // Signs stand above their cities, and the money above the map's top.
  const [above, below, beside] = stack ? [30, 8, 14] : [13, 12, 30];
  const room = map - above - below;
  const scale = Math.min(room / VIEW.height, (width - beside) / VIEW.width);
  return {
    u, width, height, stack, big, station,
    narrow: width < 192,
    tight: !stack && width < 480,
    tiny: !stack && width < 360,
    low: stack ? height < 350 : height < 240,
    brief: stack || height < 240,
    frame: {
      scale, width, height: map,
      left: Math.round(width / 2 - VIEW.middle * scale),
      top: Math.round(above + (room - VIEW.height * scale) / 2 - VIEW.top * scale),
    },
  };
}

/** How far apart the cities of two waiting orders are, in map units, so that their signs keep clear of each other. */
export function roomFor({ brief, frame }: Layout) {
  const gap = (brief ? 34 : 62) / frame.scale;
  return { w: gap * 1.5, h: gap * 0.8 };
}

/** How much two boxes share, with a margin around them. */
const shared = (a: Box, b: Box, margin = 0) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + margin) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + margin);

const between = (low: number, value: number, high: number) => Math.max(low, Math.min(high, value));

const cityAt = (network: Network, frame: Frame, city: string) => cellAt(frame, network.cities[city][1], network.cities[city][2]);

/** Puts a sign above its city, or under it, where it hides the least: other signs, its own route, its goal, other cities. */
export function placeSign(network: Network, layout: Layout, order: Order, { w, h }: Pick<Box, "w" | "h">, taken: Box[]): Spot {
  const { frame, stack } = layout;
  const [cx, cy] = cityAt(network, frame, order.from);
  const [goalX, goalY] = cityAt(network, frame, order.to);
  const way = trackCells(order.offers[0].track, frame).filter((_, i) => i % 6 === 0);
  let best: Spot = { x: between(2, Math.round(cx - w / 2), frame.width - w - 2), y: Math.max(2, cy - 9 - h), w, h, up: true, cx, cy };
  let least = Infinity;
  for (const up of [true, false])
    for (const slide of [0, -0.3, 0.3])
      for (const lift of stack ? [7, 13, 20, 28] : [9, 18, 27, 36]) {
        const x = Math.round(between(2, cx - w / 2 + slide * w, frame.width - w - 2));
        const y = up ? cy - lift - h : cy + lift;
        // Its post must stand under it.
        if (cx < x + 4 || cx > x + w - 4) continue;
        const box = { x, y, w, h };
        let cost = (up ? 0 : 12) + Math.abs(slide) * 20 + lift / 3 + (y < 2 || y + h > frame.height - 2 ? 9999 : 0);
        for (const other of taken) cost += shared(box, other, 3) * 3;
        for (const [a, b] of way) if (a > x && a < x + w && b > y && b < y + h) cost += stack ? 3 : 2;
        cost += shared(box, { x: goalX - 4, y: goalY - 15, w: 18, h: 26 });
        for (const city in network.cities) {
          if (city === order.from) continue;
          const [px, py] = cityAt(network, frame, city);
          if (px > x - 3 && px < x + w + 3 && py > y - 3 && py < y + h + 3) cost += city === order.to ? 60 : 9;
        }
        if (cost < least) [least, best] = [cost, { ...box, up, cx, cy }];
      }
  return best;
}

/** Puts a city's name beside it, clear of everything in `taken` and of the other cities. */
export function placeName(network: Network, layout: Layout, city: string, w: number, taken: Box[]): Box {
  const { frame } = layout;
  const h = 10;
  const [px, py] = cityAt(network, frame, city);
  let best: Box = { x: px, y: py, w, h };
  let least = Infinity;
  [
    [px - w / 2, py + 5], [px + 7, py - 5], [px - w - 7, py - 5], [px + 15, py - 14], [px - w - 4, py - 14],
    [px - 4, py + 5], [px - w + 4, py + 5], [px - w / 2, py - 27], [px - w / 2, py + 15],
  ].forEach(([left, y], i) => {
    const x = Math.round(between(3, left, frame.width - w - 3));
    let cost = i * 2 + Math.abs(x - left) + (y < 2 || y + h > frame.height - 1 ? 999 : 0);
    for (const other of taken) cost += shared({ x, y, w, h }, other, 1) * 5;
    for (const other in network.cities) {
      const [ox, oy] = cityAt(network, frame, other);
      if (other !== city && ox > x - 4 && ox < x + w + 4 && oy > y - 4 && oy < y + h + 4) cost += 25;
    }
    if (cost < least) [least, best] = [cost, { x, y, w, h }];
  });
  return best;
}

/** The flag over the goal. At the right edge of the map it flies to the left. */
const FLAG = { w: 14, h: 13 };
export function flagAt(network: Network, { frame }: Layout, city: string): Box & { turned: boolean } {
  const [x, y] = cityAt(network, frame, city);
  const turned = x - 1 + FLAG.w > frame.width;
  return { x: turned ? x - FLAG.w + 2 : x - 1, y: Math.max(0, y - 15), ...FLAG, turned };
}

/** Everything a name keeps clear of: signs with their posts, and the goal's flag. */
export const coverOf = (spots: Spot[], flag: Box): Box[] => [
  { x: flag.x - 2, y: flag.y, w: 16, h: 18 },
  ...spots.flatMap((spot) => [spot, { x: spot.cx - 3, y: Math.min(spot.cy, spot.y) - 1, w: 6, h: Math.abs(spot.cy - spot.y) + 3 }]),
];

/** Where money that has come in rises. */
export function paidAt(network: Network, { frame }: Layout, city: string) {
  const [x, y] = cityAt(network, frame, city);
  return { x: between(32, x, frame.width - 32), y: between(34, y - 26, frame.height - 24) };
}

/** Where a route goes back to: for a vehicle that travels west and is turned over. */
export const goesWest = ({ xs }: Track) => xs[xs.length - 1] < xs[0];
