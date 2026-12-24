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

export const loadNetwork = once(async (): Promise<Network> => {
  const response = await fetch("/rail/network.json");
  if (!response.ok) throw new Error(`network.json: ${response.status}`);
  return response.json();
});

export const loadTerrain = once(
  () =>
    new Promise<HTMLImageElement>((done, fail) => {
      const image = new Image();
      image.onload = () => done(image);
      image.onerror = () => fail(new Error("terrain.webp did not load"));
      image.src = "/rail/terrain.webp";
    }),
);

/** Gets the game's map ready while its handle is pulled. A visitor of the résumé alone never downloads it. */
export function loadMap() {
  for (const load of [loadNetwork, loadTerrain]) load().catch(() => {}); // The game asks again, and says so if it fails.
}
