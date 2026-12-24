// Turns the vehicle drawings into pixel art, one art pixel to one image pixel. The game shows them at 2 or more whole CSS pixels each.
// Run after draw_vehicles.py: node scripts/build_pixel_vehicles.mjs
// Five sheets, one vehicle a row in the order of src/data/vehicles.ts: whole trains and planes for the bays, smaller planes for narrow bays, and two sizes for the map.
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { vehicles } from "../src/data/vehicles.ts";

const at = (path) => new URL(`../${path}`, import.meta.url).pathname;
const INK = [14, 26, 48];

/** Where the front and the first car are in each train's drawing, from left to right in its units. */
const PASSENGER = [[3765, 4200], [3236, 3760]];
const PARTS = {
  via: PASSENGER,
  amtrak: PASSENGER,
  northlander: PASSENGER,
  brightline: PASSENGER,
  acela: [[3758, 4200], [3374, 3754]],
  go: [[3676, 4200], [3150, 3674]],
  rocky: [[3820, 4200], [3296, 3818]],
  ttc: [[3930, 4200], [3752, 3930]],
  cn: [[3760, 4200], [2190, 2566]],
  cpkc: [[3760, 4200], [3420, 3752]],
  bnsf: [[3760, 4200], [2972, 3312]],
  up: [[3760, 4200], [2972, 3304]],
};

/**
 * Lettering turns to noise when it shrinks. Each entry wipes a box of the drawing (left, top, right, bottom, in its units)
 * and writes the words again in pixels: words, colour, and where they start if not at the box's left. Without words it only wipes.
 */
const LETTERS = {
  aircanada: [[722, 146, 975, 180, "AIR CANADA", "#1c1c1e"]],
  airchina: [[570, 142, 975, 178, "AIR CHINA", "#1c1c1e", 780]],
  american: [[742, 154, 920, 208, "AMERICAN", "#36495a"]],
  ana: [[618, 140, 780, 172], [856, 138, 940, 176, "ANA", "#13448f"]],
  cargojet: [[612, 142, 836, 184, "CARGOJET", "#1b1b1f"]],
  cathay: [[700, 134, 960, 170, "CATHAY", "#006564", 780]],
  chinaairlines: [[545, 138, 775, 172, "CHINA AIRLINES", "#4a3f8c"]],
  delta: [[832, 146, 985, 186, "DELTA", "#17243f", 838]],
  eva: [[800, 140, 950, 175, "EVA AIR", "#00693f"]],
  jal: [[594, 134, 910, 170, "JAPAN AIRLINES", "#1b1b1f"]],
  porter: [[822, 172, 934, 220, "porter", "#0c2340"]],
  sichuan: [[562, 138, 962, 175, "SICHUAN AIRLINES", "#14509a"]],
  singapore: [[600, 136, 938, 168, "SINGAPORE", "#1b2a5c", 640]],
  starlux: [[562, 136, 768, 176, "STARLUX", "#3b3230"]],
  ups: [[764, 146, 948, 178]],
  korean: [[800, 156, 980, 202, "KOREAN", "#14306a", 822]],
  southwest: [[744, 154, 984, 206, "SOUTHWEST", "#ffffff"]],
  united: [[700, 156, 958, 198, "UNITED", "#0c3ea0", 768]],
  westjet: [[774, 154, 958, 208, "WESTJET", "#2b3278"]],
  amtrak: [[4000, 24, 4094, 82, "AMTRAK", "#ffffff", 3985]],
  acela: [[3950, 42, 4066, 88, "acela", "#17427a", 3962]],
  bnsf: [[3868, 38, 4016, 72, "BNSF", "#20242b", 3894], [3424, 38, 3570, 72, "BNSF", "#20242b", 3450]],
  brightline: [[3862, 32, 3996, 84, "brightline", "#4a4417", 3856]],
  cpkc: [[3930, 26, 4026, 60, "CPKC", "#ffffff", 3932]],
  northlander: [[3872, 42, 4000, 74]],
  up: [[3866, 34, 3990, 68, "UNION", "#c8202f", 3870], [3422, 34, 3546, 68, "UNION", "#c8202f", 3426]],
  via: [[3866, 34, 4040, 74, "VIA", "#ffc72c", 3936]],
};
/** Lettering cleared from the small art alone, because it still reads in the large. */
const SMALL = { cn: [[3876, 34, 3994, 76]] };
/** Letters three pixels wide and five high. Each digit is a row: 4 is the left pixel, 2 the middle, 1 the right. */
const FONT = {
  A: "75755", C: "74447", D: "65556", E: "74647", G: "74557", H: "55755", I: "72227", J: "11157", K: "55655", L: "44447",
  M: "57755", N: "75555", O: "75557", P: "75744", R: "75655", S: "74717", T: "72222", U: "55557", V: "55552", W: "55775",
  X: "55255", B: "75657", F: "74644", Y: "55222",
  a: "03553", b: "46556", c: "07447", e: "07567", g: "07571", h: "46555", i: "20222", l: "22222", n: "06555", o: "07557",
  p: "07574", r: "07444", t: "27223",
};

const distance = (a, b) => (a[0] - b[0]) ** 2 * 0.6 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 * 0.5;
const chroma = (c) => Math.max(...c) - Math.min(...c);

/** The few colours a picture is painted in, found by k-means from spread-out starts. */
function palette(pixels, count) {
  const sample = pixels.filter((_, i) => i % Math.ceil(pixels.length / 6000) === 0);
  const colours = [sample[0]];
  while (colours.length < count) {
    let [best, far] = [sample[0], -1];
    for (const pixel of sample) {
      const near = Math.min(...colours.map((c) => distance(c, pixel)));
      if (near > far) [best, far] = [pixel, near];
    }
    if (far < 260) break;
    colours.push(best);
  }
  for (let round = 0; round < 8; round++) {
    const sums = colours.map(() => [0, 0, 0, 0]);
    for (const pixel of sample) {
      const sum = sums[nearest(colours, pixel)];
      pixel.forEach((v, i) => (sum[i] += v));
      sum[3]++;
    }
    sums.forEach((sum, i) => sum[3] && (colours[i] = sum.slice(0, 3).map((v) => v / sum[3])));
  }
  return colours.map((c) => c.map(Math.round));
}
function nearest(colours, pixel) {
  let [best, least] = [0, Infinity];
  colours.forEach((c, i) => {
    const d = distance(c, pixel);
    if (d < least) [best, least] = [i, d];
  });
  return best;
}

/** Cuts a box out of a drawing and draws it again in `width` by `height` big pixels, each the colour that fills most of it. */
async function pixels(id, [x0, y0, x1, y1], width, height, { colours = 12, full = [4200, 130] } = {}) {
  const zoom = 3;
  // Trains start at different places, so each is read on its full width, front at 4200.
  const drawing = (await readFile(at(`public/art/vehicles/${id}.svg`), "utf8")).replace(/viewBox="[^"]*"/, `viewBox="0 0 ${full.join(" ")}"`);
  const { data, info } = await sharp(Buffer.from(drawing), { density: 72 * zoom })
    .resize({ width: full[0] * zoom })
    .extract({ left: Math.round(x0 * zoom), top: Math.round(y0 * zoom), width: Math.round((x1 - x0) * zoom), height: Math.round((y1 - y0) * zoom) })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const solid = [];
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 200) solid.push([data[i], data[i + 1], data[i + 2]]);
  const paints = palette(solid, colours);
  const art = Array.from({ length: height }, () => Array(width).fill(null));
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const votes = paints.map(() => 0);
      let [covered, all] = [0, 0];
      for (let y = Math.floor((row * info.height) / height); y < ((row + 1) * info.height) / height; y += 1) {
        for (let x = Math.floor((column * info.width) / width); x < ((column + 1) * info.width) / width; x += 1) {
          const i = (Math.min(info.height - 1, y) * info.width + Math.min(info.width - 1, x)) * 4;
          all++;
          if (data[i + 3] < 128) continue;
          covered++;
          const paint = nearest(paints, [data[i], data[i + 1], data[i + 2]]);
          votes[paint] += 1 + chroma(paints[paint]) / 200; // Paint wins over grey: that is the livery.
        }
      }
      if (covered / all >= 0.45) art[row][column] = paints[votes.indexOf(Math.max(...votes))];
    }
  }
  return art;
}

const hex = (colour) => [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16));

/** Wipes and rewrites a vehicle's lettering. `box` is the part of the drawing the art shows. Small art is only wiped. */
function letter(id, art, [x0, y0, x1, y1], write) {
  const [across, down] = [art[0].length / (x1 - x0), art.length / (y1 - y0)];
  for (const [left, top, right, bottom, words, colour, start = left] of [...(LETTERS[id] ?? []), ...((!write && SMALL[id]) || [])]) {
    const [l, t, r, b] = [(left - x0) * across, (top - y0) * down, (right - x0) * across, (bottom - y0) * down].map(Math.round);
    if (r <= 0 || l >= art[0].length) continue;
    for (let y = t; y < b; y++) {
      // Each row takes the colour it mostly has just outside the box.
      const beside = [l - 3, l - 2, l - 1, r, r + 1, r + 2].map((x) => art[y]?.[x]).filter(Boolean);
      // On a plane that is the lightest one, as the others are windows.
      const count = (colour) => beside.filter((c) => c === colour).length;
      const [most] = beside.sort((p, q) => (y1 > 200 ? q[0] + q[1] + q[2] - p[0] - p[1] - p[2] : count(q) - count(p)));
      for (let x = Math.max(0, l); x < r; x++) if (most && art[y]?.[x]) art[y][x] = most;
    }
    if (!words || !write) continue;
    let x = Math.round((start - x0) * across);
    const y = Math.round((t + b - 5) / 2);
    for (const one of words) {
      if (one === " ") {
        x += 2;
        continue;
      }
      const thin = one === "i" || one === "l";
      [...FONT[one]].forEach((bits, row) => {
        for (let i = 0; i < 3; i++) if ((Number(bits) >> (2 - i)) & 1) art[y + row][x + i - (thin ? 1 : 0)] = hex(colour);
      });
      x += thin ? 2 : 4;
    }
  }
  return art;
}

/** A dark line one pixel wide around the whole shape. */
function outline(art, sides = [1, 1, 1, 1]) {
  const [w, h] = [art[0].length, art.length];
  const [top, right, bottom, left] = sides;
  return Array.from({ length: h + top + bottom }, (_, y) =>
    Array.from({ length: w + left + right }, (_, x) => {
      const [i, j] = [x - left, y - top];
      const own = art[j]?.[i];
      if (own) return own;
      return art[j - 1]?.[i] || art[j + 1]?.[i] || art[j]?.[i - 1] || art[j]?.[i + 1] ? INK : null;
    }),
  );
}

async function save(name, art, colours = 32) {
  const [width, height] = [art[0].length, art.length];
  const data = Buffer.alloc(width * height * 4);
  art.flat().forEach((c, i) => c && data.set([...c, 255], i * 4));
  const file = await sharp(data, { raw: { width, height, channels: 4 } }).png({ palette: true, colours, compressionLevel: 9 }).toBuffer();
  await writeFile(at(`public/art/sprites/${name}.png`), file);
  return file.length;
}

/** Puts pieces side by side, sharing one dark column, and keeps the right end. */
function join(parts, width, height) {
  const long = Array.from({ length: height }, () => []);
  for (const part of parts) {
    long.forEach((row, y) => {
      if (row.length) row.pop();
      row.push(...(part[y - (height - part.length)] ?? Array(part[0].length).fill(null)));
    });
  }
  return long.map((row) => [...Array(Math.max(0, width - row.length)).fill(null), ...row.slice(-width)]);
}

const RAIL = [18, 112];
const PLANE = [40, 4, 1098, 252];
const FLAT = [1100, 260];
const ROW = [48, 16];
const blank = (w, h) => Array.from({ length: h }, () => Array(w).fill(null));
/** Lays `art` into an empty box, `x` from its left and `y` from its top. */
function lay(art, w, h, x = 0, y = 0) {
  const out = blank(w, h);
  art.forEach((row, j) => row.forEach((c, i) => c && out[y + j]?.[x + i] === null && (out[y + j][x + i] = c)));
  return out;
}
const GREY = [143, 155, 176];
/** Wheels, which the drawings leave out: two sets, each `[x, y]` where the leg starts. `foot` is the ground. */
function wheels(art, spots, foot) {
  spots.forEach(([x, y], i) => {
    for (let j = y; j < foot - 2; j++) art[j][x] ??= GREY;
    for (let k = 0; k < (i ? 1 : 2); k++)
      for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) art[foot - 4 + b][x - 2 + k * 5 + a] = a > 0 && a < 3 && b > 0 && b < 3 ? GREY : INK;
  });
  return art;
}
const trains = vehicles.filter((v) => v.kind === "train");
const planes = vehicles.filter((v) => v.kind === "plane");
const make = async (id, box, w, h, write, options) => outline(letter(id, await pixels(id, box, w, h, options), box, write));
const jet = (id) => id.startsWith("jet");

/** Rubs out what stands apart at the left: the sliver of a car the drawing cuts. */
function tidy(art) {
  const used = (x) => art.some((row) => row[x]);
  for (let x = 0; x < 60; x++) {
    if (!used(x)) continue;
    let end = x;
    while (used(end)) end++;
    if (end - x > 20) break;
    for (const row of art) row.fill(null, x, end);
    x = end;
  }
  return art;
}
// Whole trains, 702 by 20, front at the right.
const long = await Promise.all(trains.map(async ({ id }) => tidy(lay(await make(id, [0, RAIL[0], 4200, RAIL[1]], 700, 18, true), 702, 20))));
// Planes on their wheels, 184 by 49, and a smaller size for narrow bays, 148 by 40.
const stand = await Promise.all(planes.map(async ({ id }) =>
  wheels(lay(await make(id, PLANE, 182, 43, true, { full: FLAT, colours: 14 }), 184, 49, 0, jet(id) ? 4 : 0), jet(id) ? [[73, 41], [123, 40]] : [[77, 41], [154, 38]], 48)));
// On the map: a train's front with a part of its first car, or a plane, 48 by 16.
const rows = await Promise.all(vehicles.map(async ({ id, kind }) => {
  if (kind === "plane") return join([await make(id, PLANE, ROW[0] - 2, ROW[1] - 2, false, { full: FLAT, colours: 9 })], ...ROW);
  const [front, car] = await Promise.all(PARTS[id].map(([from, to], i) => make(id, [from, RAIL[0], to, RAIL[1]], i ? 24 : 26, 12, false, { colours: 9 })));
  return join([car, front], ...ROW);
}));
// Letters keep their size, so on the smaller planes the words start further left.
const k = 146 / (PLANE[2] - PLANE[0]);
LETTERS.ana = [[560, 146, 1000, 184, "ANA", "#13448f", 820]];
LETTERS.southwest = [[690, 144, 1000, 218, "SOUTHWEST", "#ffffff", 700]];
for (const { id } of planes) for (const l of LETTERS[id] ?? []) if (l[4]) {
  l[6] = Math.min(l[6] ?? l[0], 930 - (l[4].length * 4) / k);
  if (id !== "ana" && id !== "southwest") l[0] = Math.min(l[0], l[6] - 8);
}
const small = await Promise.all(planes.map(async ({ id }) =>
  wheels(lay(await make(id, PLANE, 146, 35, true, { full: FLAT, colours: 14 }), 148, 40, 0, jet(id) ? 3 : 0), jet(id) ? [[58, 33], [99, 32]] : [[62, 33], [123, 31]], 39)));
// On a phone's map: a train's front, or a plane, 34 by 14.
const tiny = await Promise.all(vehicles.map(async ({ id, kind }) =>
  kind === "train"
    ? lay(await make(id, [PARTS[id][0][0], RAIL[0], PARTS[id][0][1], RAIL[1]], 26, 12, false, { colours: 9 }), 34, 14, 3)
    : lay(await make(id, PLANE, 32, 9, false, { full: FLAT, colours: 8 }), 34, 14, 0, 3)));
const sizes = await Promise.all([save("trains", long.flat(), 256), save("planes", stand.flat(), 256), save("planes-small", small.flat(), 256), save("rows", rows.flat(), 256), save("tiny", tiny.flat(), 128)]);
console.log(`${sizes.length} files, ${Math.round(sizes.reduce((a, b) => a + b) / 1000)} KB`);
