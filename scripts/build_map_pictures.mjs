// Turns the map's drawings into pictures, which a browser paints far faster. Run after build_rail_network.py.
import sharp from "sharp";

const make = (name, width) =>
  sharp(new URL(`../public/rail/${name}.svg`, import.meta.url).pathname, { density: 72 * (width / 1000) })
    .resize({ width })
    .webp({ quality: 88, alphaQuality: 90 })
    .toFile(new URL(`../public/rail/${name}.webp`, import.meta.url).pathname);

for (const { width, height, size } of await Promise.all([make("land", 4200), make("network", 2600)])) {
  console.log(width, height, Math.round(size / 1000) + " KB");
}
