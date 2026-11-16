// Packs the shape of the land into one small picture for src/lib/terrain.ts, which paints the pixel map from it at any
// window size. Red is land, green is how mountainous it is, blue runs from dry through grass to forest.
// Run after build_rail_network.py.
import { readFile } from "node:fs/promises";
import sharp from "sharp";

const at = (name) => new URL(`../public/rail/${name}`, import.meta.url).pathname;
const { projection } = JSON.parse(await readFile(at("network.json")));

/** Real mountain ranges: half width in degrees, then longitude and latitude along the crest. */
const RANGES = [
  [1.9, [-127, 58], [-121, 54.5], [-117.5, 52], [-115, 50.5], [-113.5, 48.5], [-112, 46], [-110.5, 44], [-109, 42.8], [-106.5, 40.5], [-106, 38], [-105.5, 36]],
  [1.6, [-136, 59.5], [-130, 56], [-126, 52], [-123, 50]],
  [0.8, [-121.3, 49], [-121.6, 46.5], [-122, 44], [-122.3, 41.5]],
  [0.9, [-121, 40], [-119.5, 38], [-118.3, 36.3]],
  [0.7, [-111.7, 41.5], [-111.5, 39]],
  [1.4, [-108.5, 30], [-106.5, 26.5], [-104.5, 23.5], [-103.5, 21]],
  [0.9, [-101, 26], [-99.7, 23.5], [-98.5, 20.5]],
  [0.9, [-84.5, 34.8], [-82.3, 36.2], [-80, 38], [-78.5, 40], [-75.5, 41.8]],
  [0.8, [-74.3, 44], [-71.3, 44.3], [-69, 46]],
  [1.8, [-136, 65], [-128, 62.5]],
  [1.2, [-65, 59.5], [-62, 57]],
];
/** Woodland and dry country: longitude, latitude, the reach either way in degrees, and how strongly. */
const WOODS = [[-125, 54, 9, 6, 1], [-110, 56, 14, 4, 1], [-92, 53, 13, 5, 1], [-74, 51, 13, 6, 1], [-122, 45, 3, 5, 1], [-114, 47, 4, 4, 0.7], [-69, 46, 6, 3, 1], [-80, 38, 5, 5, 0.9], [-86, 33, 8, 3, 0.8], [-91, 46, 4, 2.500, 0.9], [-90, 18, 5, 4, 1]];
const DRY = [[-113, 34, 7, 6, 1], [-117, 40, 4, 3, 1], [-104, 30, 6, 6, 1], [-112, 27, 4, 5, 0.9], [-103, 38, 4, 5, 0.6]];

const [X, Y, W, H] = [-191, -300, 2091, 1700];
const COARSE = 6;
const [w, h] = [Math.ceil(W / COARSE), Math.ceil(H / COARSE)];
const deg = 180 / Math.PI;
const near = (x, y, [ax, ay], [bx, by]) => {
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
  return Math.hypot((x - ax - t * (bx - ax)) * 0.75, y - ay - t * (by - ay));
};
const spread = (list, lon, lat) => Math.max(...list.map(([x, y, rx, ry, k]) => k * Math.max(0, Math.min(1, 1.6 - 1.2 * Math.hypot((lon - x) / rx, (lat - y) / ry)))));
const raw = Buffer.alloc(w * h * 3);
for (let j = 0; j < h; j++) {
  for (let i = 0; i < w; i++) {
    const lon = ((X + (i + 0.5) * COARSE) / projection.scale + projection.x0) * deg;
    const lat = (2 * Math.atan(Math.exp(-((Y + (j + 0.5) * COARSE) / projection.scale + projection.y0))) - Math.PI / 2) * deg;
    let peak = 0;
    for (const [half, ...line] of RANGES) for (let k = 1; k < line.length; k++) peak = Math.max(peak, 1 - near(lon, lat, line[k - 1], line[k]) / (2 * half));
    const p = (j * w + i) * 3;
    raw[p + 1] = Math.round(peak * 15) * 17;
    raw[p + 2] = Math.round((0.5 + 0.5 * spread(WOODS, lon, lat) - 0.5 * spread(DRY, lon, lat)) * 15) * 17;
  }
}
const kinds = await sharp(raw, { raw: { width: w, height: h, channels: 3 } }).resize(W, H, { kernel: "nearest", fit: "fill" }).raw().toBuffer();
const shape = await sharp(at("land.svg")).resize(W, H, { fit: "fill" }).flatten({ background: "#0f5bd0" }).removeAlpha().raw().toBuffer();
// The drawing's land is green and its water blue.
for (let p = 0; p < W * H; p++) kinds[p * 3] = shape[p * 3 + 2] < 140 ? 255 : 0;
const { size } = await sharp(kinds, { raw: { width: W, height: H, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(at("terrain.webp"));
console.log(`terrain.webp ${Math.round(size / 1000)} KB`);
