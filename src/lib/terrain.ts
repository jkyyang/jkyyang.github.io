import { cellAt, stepped, type Frame } from "./pixels";
import type { Network } from "./rail";

/** The part of the drawing public/rail/terrain.webp covers. See scripts/build_map_pictures.mjs. */
const PICTURE = { x: -191, y: -300, w: 2091, h: 1700 };

const COLOURS = {
  sea: "#0f5bd0",
  wave: "#3a7be3",
  shallow: "#2b76e0",
  foam: "#6fa8f2",
  bank: "#1b5a3c",
  grass: "#3c9455",
  meadow: "#4ba45c",
  wood: "#2f8250",
  dry: "#a59a4c",
  dryDark: "#948a43",
  snow: "#eef5fb",
  snowDark: "#cfe0f5",
  rail: "#2f7d4a",
  pine: "#1d5f41",
  pineLight: "#4fae6b",
  trunk: "#3b2a2a",
  rock: "#7d8798",
  rockDark: "#535f75",
  rockLight: "#a9b3c2",
} as const;
type Colour = keyof typeof COLOURS;

/** How much of its red, green and blue a colour keeps at night. */
const NIGHT = [0.42, 0.5, 0.66];

/** Drawings, one letter a pixel. A small map takes the small ones. */
const LETTERS: Record<string, Colour> = { p: "pine", l: "pineLight", t: "trunk", r: "rock", d: "rockDark", i: "rockLight", s: "snow" };
const PINE = ["..l..", ".lll.", ".llp.", "llppp", ".llp.", "llppp", "lpppp", "..t.."];
const BUSH = [".ll.", "lllp", "lppp"];
const PEAK = ["......s......", ".....sss.....", "....ssssd....", "...sissdsd...", "..iirsrdddd..", "..irrrrdddd..", ".iirrrrrdddd.", "iirrrrrrddddd"];
const HILL = ["...ii...", "..irrd..", ".irrrdd.", "irrrrddd"];
const SMALL_PINE = [".l.", "llp", "lpp", ".t."];
const SMALL_PEAK = ["...s...", "..ssd..", ".srsdd.", ".rrrdd.", "rrrrddd"];

/** The same number between 0 and 1 for the same place, every time. */
export function chance(x: number, y: number, salt = 0) {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(salt + 1, 2147483647);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** Here and there a short crest on open water. */
function wave(x: number, y: number) {
  const [gx, gy] = [Math.floor(x / 26), Math.floor(y / 15)];
  if (chance(gx, gy, 60) > 0.42) return false;
  const dx = x - gx * 26 - Math.floor(chance(gx, gy, 61) * 18);
  const dy = y - gy * 15 - Math.floor(chance(gx, gy, 62) * 12);
  return dy === 0 ? dx >= 2 && dx <= 4 : dy === 1 && (dx === 0 || dx === 1 || dx === 5 || dx === 6);
}

/** Smooth patches about `size` pixels across, 0 to 1. */
function patches(x: number, y: number, size: number, salt: number) {
  const [gx, gy] = [Math.floor(x / size), Math.floor(y / size)];
  const [fx, fy] = [x / size - gx, y / size - gy];
  const mix = (a: number, b: number, f: number) => a + (b - a) * f * f * (3 - 2 * f);
  return mix(
    mix(chance(gx, gy, salt), chance(gx + 1, gy, salt), fx),
    mix(chance(gx, gy + 1, salt), chance(gx + 1, gy + 1, salt), fx),
    fy,
  );
}

/** How many steps, up to 9, each pixel is from land. Two passes over the picture. */
function fromLand(land: Uint8Array, cols: number, rows: number) {
  const steps = land.map((is) => (is ? 0 : 9));
  const near = (i: number, j: number, there: boolean) => {
    if (there && steps[j] + 1 < steps[i]) steps[i] = steps[j] + 1;
  };
  for (let i = 0; i < steps.length; i++) {
    near(i, i - 1, i % cols > 0);
    near(i, i - cols, i >= cols);
  }
  for (let i = steps.length - 1; i >= 0; i--) {
    near(i, i + 1, i % cols < cols - 1);
    near(i, i + cols, i < cols * (rows - 1));
  }
  return steps;
}

/** Paints land, water, woods, mountains and railways once, one canvas pixel for each art pixel. */
export function paintTerrain(canvas: HTMLCanvasElement, picture: HTMLImageElement, frame: Frame, network: Network, night: boolean) {
  const { scale, left, top, width: cols, height: rows } = frame;
  [canvas.width, canvas.height] = [cols, rows];
  const paper = canvas.getContext("2d", { willReadFrequently: true })!;
  // Shrinking the picture to one value a pixel decides each pixel by what most of it covers.
  paper.imageSmoothingQuality = "high";
  paper.drawImage(picture, left + PICTURE.x * scale, top + PICTURE.y * scale, PICTURE.w * scale, PICTURE.h * scale);
  const data = paper.getImageData(0, 0, cols, rows);
  const from = data.data.slice();
  const out = new Uint32Array(data.data.buffer);
  const ink = Object.fromEntries(
    Object.entries(COLOURS).map(([name, hex]) => {
      const [r, g, b] = [1, 3, 5].map((at, i) => Math.round(parseInt(hex.slice(at, at + 2), 16) * (night ? NIGHT[i] : 1)));
      return [name, (0xff000000 | (b << 16) | (g << 8) | r) >>> 0];
    }),
  ) as Record<Colour, number>;

  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < cols && y < rows;
  // The picture's right edge is open sea.
  const isLand = Uint8Array.from({ length: cols * rows }, (_, i) => Number(from[i * 4] > 127 && i % cols < left + 1500 * scale));
  const land = (x: number, y: number) => isLand[Math.min(rows - 1, y) * cols + x] > 0;
  const height = (x: number, y: number) => from[(y * cols + x) * 4 + 1] / 255;
  const wood = (x: number, y: number) => from[(y * cols + x) * 4 + 2] / 255;
  const away = fromLand(isLand, cols, rows);
  const small = scale < 0.22;

  // Snow lies north of 60 degrees, with a ragged edge.
  const { y0, scale: unit } = network.projection;
  const snowLine = (-Math.log(Math.tan(Math.PI / 4 + Math.PI / 6)) - y0) * unit;

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      // Patches belong to places on the map, so they don't swim when the window changes.
      const [px, py] = [x - left, y - top];
      const i = y * cols + x;
      let colour: Colour;
      if (isLand[i]) {
        const kind = wood(x, y) + (chance(px, py) - 0.5) * 0.1;
        const patch = patches(px, py, small ? 8 : 13, 1);
        if (!land(x, y + 1)) colour = "bank";
        else if (py / scale < snowLine + 80 * (patches(px, py, 14, 7) - 0.5)) colour = patch > 0.68 ? "snowDark" : "snow";
        else if (kind < 0.24) colour = patch > 0.64 ? "dryDark" : "dry";
        else colour = patch > 0.7 ? "meadow" : patch < 0.2 + 0.25 * kind ? "wood" : "grass";
      } else colour = away[i] === 1 ? "foam" : away[i] < 5 ? "shallow" : wave(px, py) ? "wave" : "sea";
      out[i] = ink[colour];
    }
  }

  // Railways, and the clear ground beside them and around cities.
  const clear = new Uint8Array(cols * rows);
  for (const [, , , , line] of network.edges) {
    const xs = line.filter((_, i) => i % 2 === 0).map((v) => v / 10);
    const ys = line.filter((_, i) => i % 2 === 1).map((v) => v / 10);
    for (const [x, y] of stepped(xs, ys, frame)) {
      if (!inside(x, y)) continue;
      if (land(x, y)) out[y * cols + x] = ink.rail;
      clear[y * cols + x] = 1;
    }
  }
  for (const [, x, y] of Object.values(network.cities)) {
    const [cx, cy] = cellAt(frame, x, y);
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) if (inside(cx + dx, cy + dy)) clear[(cy + dy) * cols + cx + dx] = 1;
  }

  /** A drawing stands on land, and may cover two pixels of railway at most. */
  const free = (x: number, y: number, w: number, h: number) => {
    let hidden = 0;
    for (let dy = 0; dy < h; dy++)
      for (let dx = 0; dx < w; dx++) {
        if (!inside(x + dx, y + dy) || !land(x + dx, y + dy + 1)) return false;
        if (clear[(y + dy) * cols + x + dx] && ++hidden > 2) return false;
      }
    return true;
  };
  const stamp = (art: string[], x: number, y: number) => {
    art.forEach((row, dy) =>
      [...row].forEach((letter, dx) => {
        if (letter !== ".") out[(y + dy) * cols + x + dx] = ink[LETTERS[letter]];
        clear[(y + dy) * cols + x + dx] = 1;
      }),
    );
  };
  const scatter = (stepX: number, stepY: number, salt: number, pick: (x: number, y: number, luck: number) => string[] | null) => {
    for (let gy = Math.floor(-top / stepY); gy * stepY + top < rows; gy++) {
      for (let gx = Math.floor(-left / stepX); gx * stepX + left < cols; gx++) {
        const x = gx * stepX + left + Math.floor(chance(gx, gy, salt) * stepX * 0.7);
        const y = gy * stepY + top + Math.floor(chance(gx, gy, salt + 1) * stepY * 0.7);
        if (!inside(x, y)) continue;
        const art = pick(x, y, chance(gx, gy, salt + 2));
        if (art && free(x, y, art[0].length, art.length)) stamp(art, x, y);
      }
    }
  };
  if (small) {
    scatter(8, 6, 20, (x, y) => (height(x, y) > 0.5 ? SMALL_PEAK : null));
    scatter(7, 6, 40, (x, y, luck) => (wood(x, y) > 0.55 && luck < 0.22 ? SMALL_PINE : null));
  } else {
    scatter(12, 8, 20, (x, y, luck) => (height(x, y) > 0.56 ? PEAK : height(x, y) > 0.4 && luck < 0.7 ? HILL : null));
    scatter(8, 8, 40, (x, y, luck) => (wood(x, y) > 0.55 && luck < (wood(x, y) - 0.42) * 0.7 ? (luck < 0.05 ? BUSH : PINE) : null));
  }
  paper.putImageData(data, 0, 0);
}
