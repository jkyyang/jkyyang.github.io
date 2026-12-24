import { CELL, cellAt, stepped, type Frame } from "./pixels";
import type { Network } from "./rail";

/** The part of the drawing public/rail/terrain.webp covers. See scripts/build_map_pictures.mjs. */
const PICTURE = { x: -191, y: -300, w: 2091, h: 1700 };

const COLOURS = {
  wave: "#3a7be3",
  sea: "#0f5bd0",
  shallow: "#2069da",
  bank: "#1b5a3c",
  grass: "#2b7a52",
  meadow: "#30815a",
  wood: "#266e49",
  dry: "#527a45",
  dryDark: "#4a7040",
  snow: "#dfe9f2",
  snowDark: "#c3d6f3",
  rail: "#1f6342",
  pine: "#1b5a3c",
  pineLight: "#4aa577",
  trunk: "#0e1a30",
  rock: "#5d687b",
  rockDark: "#3d4a5c",
} as const;
type Colour = keyof typeof COLOURS;

/** How much of its red, green and blue a colour keeps at night. */
const NIGHT = [0.42, 0.52, 0.6];

/** Drawings, one letter a pixel. */
const LETTERS: Record<string, Colour> = { p: "pine", l: "pineLight", t: "trunk", r: "rock", d: "rockDark", s: "snow" };
const PINE = [".l.", "llp", "lpp", ".t."];
const BUSH = ["lp", "pp"];
const PEAK = ["...s...", "..ssd..", ".srsdd.", ".rrrdd.", "rrrrddd"];
const HILL = ["..r..", ".rrd.", "rrrdd"];

/** The same number between 0 and 1 for the same place, every time. */
function chance(x: number, y: number, salt = 0) {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(salt + 1, 2147483647);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** Here and there a short crest on open water. */
function wave(x: number, y: number) {
  const [gx, gy] = [Math.floor(x / 14), Math.floor(y / 9)];
  if (chance(gx, gy, 60) > 0.5) return false;
  const [ax, ay] = [Math.floor(chance(gx, gy, 61) * 9), Math.floor(chance(gx, gy, 62) * 8)];
  const [dx, dy] = [x - gx * 14 - ax, y - gy * 9 - ay];
  return dy === 0 ? dx === 1 || dx === 2 : dy === 1 && (dx === 0 || dx === 3);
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

/** Paints land, water, woods, mountains and railways once, one canvas pixel for each CELL of the screen. */
export function paintTerrain(canvas: HTMLCanvasElement, picture: HTMLImageElement, frame: Frame, network: Network | null, night = false) {
  const cols = Math.ceil(frame.width / CELL);
  const rows = Math.ceil(frame.height / CELL);
  [canvas.width, canvas.height] = [cols, rows];
  const paper = canvas.getContext("2d", { willReadFrequently: true })!;
  const { scale, left, top } = frame;
  // Shrinking the picture to one value a pixel decides each pixel by what most of it covers.
  paper.imageSmoothingQuality = "high";
  paper.drawImage(picture, (left + PICTURE.x * scale) / CELL, (top + PICTURE.y * scale) / CELL, (PICTURE.w * scale) / CELL, (PICTURE.h * scale) / CELL);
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
  const land = (x: number, y: number) => from[(Math.max(0, Math.min(rows - 1, y)) * cols + Math.max(0, Math.min(cols - 1, x))) * 4] > 127;
  const height = (x: number, y: number) => from[(y * cols + x) * 4 + 1] / 255;
  const wood = (x: number, y: number) => from[(y * cols + x) * 4 + 2] / 255;
  // Patches belong to places on the map, so they don't swim when the window changes.
  const ox = Math.round(left / CELL);
  const oy = Math.round(top / CELL);

  // Snow lies north of 60 degrees, with a ragged edge.
  const snowLine = network ? (-Math.log(Math.tan(Math.PI / 4 + Math.PI / 6)) - network.projection.y0) * network.projection.scale : -100;
  const snowy = (x: number, y: number) => (y * CELL - top) / scale < snowLine + 80 * (patches(x - ox, y - oy, 9, 7) - 0.5);

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const [px, py] = [x - ox, y - oy];
      let colour: Colour;
      if (land(x, y)) {
        const kind = wood(x, y) + (chance(px, py) - 0.5) * 0.12;
        const patch = patches(px, py, 7, 1);
        if (!land(x, y + 1)) colour = "bank";
        else if (snowy(x, y)) colour = patch > 0.68 ? "snowDark" : "snow";
        else if (kind < 0.24) colour = patch > 0.64 ? "dryDark" : "dry";
        else colour = patch > 0.7 ? "meadow" : patch < 0.2 + 0.25 * kind ? "wood" : "grass";
      } else {
        let coast = false;
        for (let dy = -2; dy <= 2 && !coast; dy++) for (let dx = -2; dx <= 2; dx++) if (Math.abs(dx) + Math.abs(dy) < 3 && land(x + dx, y + dy)) coast = true;
        colour = coast ? "shallow" : wave(px, py) ? "wave" : "sea";
      }
      out[y * cols + x] = ink[colour];
    }
  }

  // Railways, and the clear ground beside them and around cities.
  const clear = new Uint8Array(cols * rows);
  const keep = (x: number, y: number, r: number) => {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (inside(x + dx, y + dy)) clear[(y + dy) * cols + x + dx] = 1;
  };
  if (network) {
    for (const [, , , , line] of network.edges) {
      const xs = line.filter((_, i) => i % 2 === 0).map((v) => v / 10);
      const ys = line.filter((_, i) => i % 2 === 1).map((v) => v / 10);
      for (const [x, y] of stepped(xs, ys, frame).cells) {
        if (!inside(x, y)) continue;
        out[y * cols + x] = ink.rail;
        keep(x, y, 0);
      }
    }
    for (const [, x, y] of Object.values(network.cities)) keep(...cellAt(frame, x, y), 4);
  }

  const free = (x: number, y: number, w: number, h: number) => {
    for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) if (!inside(x + dx, y + dy) || !land(x + dx, y + dy + 1) || clear[(y + dy) * cols + x + dx]) return false;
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
    for (let gy = Math.floor(-oy / stepY); gy * stepY + oy < rows; gy++) {
      for (let gx = Math.floor(-ox / stepX); gx * stepX + ox < cols; gx++) {
        const x = gx * stepX + ox + Math.floor(chance(gx, gy, salt) * stepX);
        const y = gy * stepY + oy + Math.floor(chance(gx, gy, salt + 1) * stepY);
        if (!inside(x, y)) continue;
        const art = pick(x, y, chance(gx, gy, salt + 2));
        if (art && free(x, y, art[0].length, art.length)) stamp(art, x, y);
      }
    }
  };
  scatter(7, 5, 20, (x, y, luck) => (height(x, y) > 0.58 ? PEAK : height(x, y) > 0.4 && luck < 0.8 ? HILL : null));
  scatter(5, 5, 40, (x, y, luck) => (wood(x, y) > 0.55 && luck < (wood(x, y) - 0.45) * 0.62 ? (luck < 0.05 ? BUSH : PINE) : null));
  paper.putImageData(data, 0, 0);
}
