import styles from "./flaps.module.css";

/** Dresses one half of a tile, the lower one if `low`. */
export type Face = (half: HTMLElement, low: boolean) => void;

const FALL = "cubic-bezier(.5,0,.9,.7)";
const LAND = "cubic-bezier(.2,.5,.5,1)";

/**
 * Turns one tile of a split-flap board through its faces, `each` milliseconds a face. The first face shows already. The last one has to lie
 * under the tile: its upper half is only uncovered. The upper half of a face falls, then the lower half of the next one lands, the last one
 * with a small bounce. Returns the movement that ends last.
 */
export function flap(tile: HTMLElement, faces: Face[], { height, each, delay = 0, light = 0 }: { height: number; each: number; delay?: number; light?: number }) {
  const last = faces.length - 1;
  const bent = (degrees: number) => `perspective(${height * 2.4}px) rotateX(${degrees}deg)`;
  let end!: Animation;
  faces.forEach((dress, k) => {
    for (const low of [false, true]) {
      if (k === last && !low) continue;
      const half = document.createElement("i");
      half.className = low ? `${styles.flap} ${styles.low}` : styles.flap;
      half.style.cssText = `top:${low ? "50%" : 0};z-index:${low ? k : last - k};transform-origin:50% ${low ? 0 : 100}%`;
      half.toggleAttribute("data-low", low);
      dress(half, low);
      tile.append(half);
      // What still shows of the first face needs no movement.
      if (low && !k) continue;
      const landing = low && k === last;
      const timing = {
        duration: landing ? each : each / 2,
        delay: delay + (low ? k - 0.5 : k) * each,
        easing: low ? LAND : FALL,
        fill: "both" as const,
      };
      const move = half.animate({ transform: (landing ? [90, 0, 14, 0] : low ? [90, 0] : [0, -90]).map(bent) }, timing);
      if (light) half.animate({ opacity: low ? [light, light / 3, light / 2, 0] : [light / 3, light * 1.8] }, { ...timing, pseudoElement: "::after" });
      if (landing) end = move;
    }
  });
  return end;
}
