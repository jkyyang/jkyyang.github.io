// Draws the GitHub profile's banner and link buttons from the homepage's map, train and split-flap cards.
// Usage: node scripts/build_profile_banner.mts <folder>
import { readFileSync, writeFileSync } from "node:fs";
import { flight } from "../src/lib/flight.ts";
import { findRoute } from "../src/lib/rail.ts";
import { makeTrack } from "../src/lib/track.ts";

const read = (path: string) => readFileSync(new URL(`../public/${path}`, import.meta.url), "utf8");
const network = JSON.parse(read("rail/network.json"));
const lines = read("rail/network.svg").match(/ d="([^"]+)"/)![1];
const land = read("rail/land.svg").replace(/^<svg[^>]*>|<\/svg>\s*$/g, "");
const train = read("art/vehicles/via.svg").replace(/^<svg[^>]*>|<\/svg>\s*$/g, "");
const [from, to] = ["Vancouver", "Mississauga"];
const rail = makeTrack(findRoute(network, from, to)!.path);
const air = makeTrack(flight(network, from, to).path);

/** A row of split-flap cards with its left edge at `left` and its middle at `y`. */
const flaps = (name: string, left: number, y: number) => {
  const [w, h, gap] = [16, 26, 2];
  const width = name.length * (w + gap) - gap;
  const cards = [...name.toUpperCase()].map((letter, i) => {
    const cx = left + i * (w + gap);
    return `<path fill="#23262d" d="M${cx} ${y - h / 2}h${w}v${h}h-${w}z"/><path fill="#30343d" d="M${cx} ${y - h / 2}h${w}v${h / 2}h-${w}z"/><text x="${cx + w / 2}" y="${y + 7}">${letter}</text>`;
  });
  return `<path fill="#05080f" d="M${left - 4} ${y - h / 2 - 4}h${width + 8}v${h + 8}h-${width + 8}z"/>${cards.join("")}<path fill="#05080f" d="M${left} ${y - 0.6}h${width}v1.2h-${width}z"/>`;
};
const TEXT = 'text{font:500 19px "Helvetica Neue",Arial,sans-serif;fill:#fff;text-anchor:middle}';

const city = (name: string) => {
  const [, x, y] = network.cities[name];
  const left = x > 700 ? x + 20 : x - 20 - (name.length * 18 - 2);
  return `<circle cx="${x}" cy="${y}" r="8" fill="#fff" stroke="#0e1a30" stroke-width="4"/>${flaps(name, left, y)}`;
};

writeFileSync(
  `${process.argv[2]}/banner.svg`,
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-130 160 1240 480" width="1240" height="480">
<style>
${TEXT}
.route{stroke-dasharray:1;animation:draw 2.4s ease-out}
.plane{offset-path:path("${air.d}");offset-distance:50%;animation:ride 14s ease-in-out infinite alternate}
.train{animation:arrive 4s cubic-bezier(.1,.7,.2,1)}
@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes ride{from{offset-distance:4%}to{offset-distance:96%}}
@keyframes arrive{from{transform:translateX(-1300px)}}
@media (prefers-reduced-motion:reduce){.route,.plane,.train{animation:none}}
</style>
<rect x="-130" y="160" width="1240" height="480" fill="#0f5bd0"/>
${land}
<path fill="none" stroke="#fff" stroke-opacity=".42" stroke-linejoin="round" d="${lines}"/>
<g fill="none" stroke-linejoin="round"><path class="route" pathLength="1" stroke="#fff" stroke-width="9" d="${rail.d}"/>
<path class="route" pathLength="1" stroke="#343b46" stroke-width="5" d="${rail.d}"/>
<path stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 8" d="${air.d}"/></g>
${city(from)}
${city(to)}
<path class="plane" fill="#fff" stroke="#0e1a30" stroke-width="4" stroke-linejoin="round" d="M35 0C30-5 22-5 16-5H8L-10-34H-18L-8-5H-22L-30-14H-35L-31 0L-35 14H-30L-22 5H-8L-18 34H-10L8 5H16C22 5 30 5 35 0Z"/>
<g transform="translate(-1604 559.5) scale(.62)"><path fill="#0e1a30" d="M0 114h4400v16H0z"/><path fill="#c3cbd6" d="M0 109h4400v5H0z"/><g class="train">${train}</g></g>
</svg>
`,
);

for (const name of ["Website", "LinkedIn", "Scholar", "Email"]) {
  const width = name.length * 18 + 6;
  writeFileSync(
    `${process.argv[2]}/${name.toLowerCase()}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 34" width="${width}" height="34"><style>${TEXT}</style>${flaps(name, 4, 17)}</svg>\n`,
  );
}
