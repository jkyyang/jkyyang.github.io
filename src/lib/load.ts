import type { Network } from "./rail";

/** Loads a file once, however often it is asked for. After a failure the next one to ask tries again. */
function once<T>(load: () => Promise<T>) {
  let loading: Promise<T> | null = null;
  return () =>
    (loading ??= load().catch((error) => {
      loading = null;
      throw error;
    }));
}

const picture = (src: string) =>
  new Promise<HTMLImageElement>((done, fail) => {
    const image = new Image();
    image.onload = () => done(image);
    image.onerror = () => fail(new Error(`${src} did not load`));
    image.src = src;
  });

export const loadNetwork = once(async (): Promise<Network> => {
  const response = await fetch("/rail/network.json");
  if (!response.ok) throw new Error(`network.json: ${response.status}`);
  return response.json();
});

export const loadTerrain = once(() => picture("/rail/terrain.webp"));

/** The vehicles, one a row: whole trains and planes for the bays, and two sizes for the map. From scripts/build_pixel_vehicles.mjs. */
const SHEETS = ["trains", "planes", "planes-small", "rows", "tiny"] as const;
export type Sheets = Record<(typeof SHEETS)[number], HTMLImageElement>;
export const loadSheets = once(
  async () => Object.fromEntries(await Promise.all(SHEETS.map(async (name) => [name, await picture(`/art/sprites/${name}.png`)]))) as Sheets,
);

/** Frames, tiles and scenery from scripts/draw_game_ui.py. The first ones have a night version, `-n`. */
const TURNING = [
  "bay", "cap", "clock-late", "clock-strip", "face", "frame", "green", "green-in", "grey", "ground", "hills", "lamp", "paper", "pillar", "place-1",
  "place-2", "place-3", "plate", "post", "roof", "sign", "station", "terminal", "tower", "tree", "wood", "wood-in",
];
const STEADY = ["arrow", "arrow-ink", "cargo", "clock", "close", "coin", "flag", "medal-bronze", "medal-gold", "medal-silver", "pause", "pick"];
const fileOf = (name: string, night: boolean) => `/art/game/${name}${night && TURNING.includes(name) ? "-n" : ""}.png`;

const pictures = [false, true].map((night) => once(async () => Object.fromEntries(await Promise.all([...TURNING, ...STEADY].map(async (name) => [name, await picture(fileOf(name, night))])))));
/** All of them, and the face of the clock, which is drawn on. */
export const loadPictures = (night: boolean): Promise<Record<string, HTMLImageElement>> => pictures[Number(night)]();

/** Each picture as a CSS variable, `--f-roof` for roof.png, so that the stylesheet needs no second list for the night. */
export const pictureVariables = (night: boolean) =>
  Object.fromEntries([...TURNING, ...STEADY].map((name) => [`--f-${name}`, `url("${fileOf(name, night)}")`]));

/** Gets the game ready while the edge is pulled towards it. A visitor of the résumé alone never downloads a picture or the rail network. The code and the styles come with the page. */
export function loadGame(night: boolean) {
  // The game asks again, and says so if it fails.
  for (const load of [loadNetwork, loadTerrain, loadSheets, () => loadPictures(night)]) load().catch(() => {});
}
