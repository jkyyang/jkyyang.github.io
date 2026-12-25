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

/** Changes the page. The new one fades in over the old, and the first screen, which has its own evening, is left out: globals.css. */
function page(night: boolean, atOnce = false) {
  const set = () => {
    document.documentElement.toggleAttribute("data-night", night);
    window.dispatchEvent(new Event("night"));
  };
  if (atOnce || !("startViewTransition" in document) || calm() || still()) return set();
  document.startViewTransition(set).ready.catch(() => {});
}

/** Plays the change on the first screen, and calls `page` when the rest has to follow. False if it can't now. */
type Evening = (night: boolean, page: (night: boolean, atOnce?: boolean) => void) => boolean;
let evening: Evening | null = null;
/** Where the last press leads, until the page has got there. */
let heading: boolean | null = null;

/** The first screen offers its evening. */
export function offerEvening(offer: Evening) {
  evening = offer;
  const there = onNight(() => (heading = null));
  return () => {
    there();
    evening = null;
  };
}

/** Changes between day and night, and remembers it. */
export function turn() {
  const night = !(heading ?? isNight());
  heading = night;
  try {
    localStorage.setItem("night", night ? "on" : "off");
  } catch {
    // Private windows may keep nothing.
  }
  if (!evening?.(night, page)) page(night);
}
