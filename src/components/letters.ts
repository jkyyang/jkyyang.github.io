import { skylines } from "@/data/skylines";
import { flap } from "./flaps";

/** Places on the board, as many as the longest name has letters. */
export const PLACES = Math.max(...skylines.map(({ name }) => name.length));

/** Milliseconds between one letter and the next, and for each letter that a tile turns through. */
const STAGGER = 45;
const EACH = 90;

/** Spells the names of the cities on the small board, letter by letter like the one in a station. `start` stands there already. */
export function speller(board: HTMLElement, start: string) {
  const tiles = [...board.children] as HTMLElement[];
  let shown = start.toUpperCase();

  return function spell(name: string, atOnce = false) {
    const next = name.toUpperCase();
    tiles.forEach((tile, n) => {
      const [from, to] = [shown[n]?.trim() ?? "", next[n]?.trim() ?? ""];
      if (from === to && !atOnce) return;
      // The new letter stands there at once, and the flaps lie over it until they have landed. Those of the name before go.
      tile.textContent = to;
      tile.toggleAttribute("data-empty", !to && (atOnce || !from));
      if (atOnce || (!from && !to)) return;
      const code = to ? to.charCodeAt(0) : 65 + n;
      const faces = [from, ...[7, 14, 21].map((by) => String.fromCharCode(65 + ((code + by + n * 3) % 26))), to];
      const landed = flap(
        tile,
        faces.map((letter) => (half) => (half.textContent = letter)),
        { height: tile.offsetHeight, each: EACH, delay: n * STAGGER },
      );
      const flaps = [...tile.children];
      landed.finished.then(
        () => {
          // Another name can have come meanwhile.
          if (!flaps[0].isConnected) return;
          tile.textContent = to;
          tile.toggleAttribute("data-empty", !to);
        },
        () => {},
      );
    });
    shown = next;
  };
}
