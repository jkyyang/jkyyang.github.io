import { calm, still } from "./motion";

/** Runs before the page is drawn, so that it never flashes. The visitor's own choice comes first, then the system's setting. It also marks that scripts run. */
export const NIGHT = `{document.documentElement.setAttribute("data-script","");const dark=matchMedia("(prefers-color-scheme: dark)");
const set=()=>{let own;try{own=localStorage.getItem("night")}catch{}
document.documentElement.toggleAttribute("data-night",own?own==="on":dark.matches);dispatchEvent(new Event("night"))};
set();dark.addEventListener("change",set);addEventListener("storage",set)}`;

export const isNight = () => document.documentElement.hasAttribute("data-night");

/** Hears every change between day and night. */
export function onNight(change: () => void) {
  window.addEventListener("night", change);
  return () => window.removeEventListener("night", change);
}

/** Changes between day and night, and remembers it. The new one spreads in a circle from `from`. */
export function turn(from: Element) {
  const night = !isNight();
  const set = () => {
    document.documentElement.toggleAttribute("data-night", night);
    window.dispatchEvent(new Event("night"));
  };
  try {
    localStorage.setItem("night", night ? "on" : "off");
  } catch {
    // Private windows may keep nothing.
  }
  if (!("startViewTransition" in document) || calm() || still()) return set();
  const box = from.getBoundingClientRect();
  const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(set).ready.then(
    () =>
      document.documentElement.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
        { duration: 700, easing: "cubic-bezier(0.4, 0, 0.2, 1)", pseudoElement: "::view-transition-new(root)" },
      ),
    () => {},
  );
}
