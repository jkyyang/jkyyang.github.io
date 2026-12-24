import { calm } from "./motion";

const COLOURS = ["#0f5bd0", "#2b7a52", "#0e1a30", "#c3d6f3", "#c6ddd1", "#ffffff"];
const SQUARES = 90;

/** Pixels burst out of an element, toward the middle, and rain down. A word lands in the middle of the screen, unless it is empty. On a phone or tablet an open dialog stays clear: the pixels pass behind it and the word lands above it. */
export function tada(from: Element, text = "Tada!") {
  if (calm()) return;
  const box = from.getBoundingClientRect();
  const side = box.left > innerWidth / 2 ? -1 : 1;
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  // A popover lies over an open dialog too.
  layer.popover = "manual";
  layer.style.cssText = "position:fixed;inset:0;z-index:50;width:auto;height:auto;margin:0;border:0;padding:0;background:none;overflow:hidden;pointer-events:none";
  const dialog = innerWidth < 1024 ? document.querySelector("dialog[open]")?.getBoundingClientRect() : undefined;
  if (dialog) {
    const { left, top, right, bottom } = dialog;
    layer.style.clipPath = `path(evenodd, "M0 0H${innerWidth}V${innerHeight}H0ZM${left} ${top}H${right}V${bottom}H${left}Z")`;
  }
  const room = dialog ? dialog.top : innerHeight;

  for (let i = 0; i < SQUARES; i++) {
    const square = document.createElement("i");
    const size = 8 + 4 * Math.floor(Math.random() * 4);
    square.style.cssText = `position:absolute;left:${box.left + box.width / 2}px;top:${box.bottom}px;width:${size}px;height:${size}px;background:${COLOURS[i % COLOURS.length]}`;
    const x = side * Math.random() ** 0.8 * innerWidth * 0.95;
    const up = innerHeight * (0.1 + Math.random() * 0.55);
    square.animate(
      [
        { transform: "translate(0, 0)", easing: "cubic-bezier(0.1, 0.7, 0.4, 1)" },
        { transform: `translate(${x * 0.7}px, ${up}px)`, offset: 0.4, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)" },
        { transform: `translate(${x}px, ${innerHeight + 40}px)` },
      ],
      { duration: 1300 + Math.random() * 700, fill: "forwards" },
    );
    layer.append(square);
  }

  const word = document.createElement("p");
  word.textContent = text;
  word.style.cssText =
    `position:absolute;inset:0 0 auto;height:${room}px;display:grid;place-items:center;font:400 min(clamp(120px,24vw,320px),${room}px)/1 var(--font-pixel);color:#fff;-webkit-text-stroke:min(16px,0.13em) #0e1a30;paint-order:stroke fill`;
  word.animate(
    [
      { transform: "scale(0)", easing: "cubic-bezier(0.2, 1.6, 0.4, 1)" },
      { transform: "scale(1)", offset: 0.25 },
      { transform: "scale(1)", offset: 0.75, easing: "ease-in" },
      { transform: "translateY(-100vh)" },
    ],
    { duration: 1800, delay: 250, fill: "both" },
  );
  layer.append(word);

  document.body.append(layer);
  layer.showPopover?.();
  setTimeout(() => layer.remove(), 2200);
}
