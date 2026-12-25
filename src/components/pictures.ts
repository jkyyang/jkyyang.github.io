import { within } from "@/lib/wait";
import styles from "./skyline.module.css";

export const url = (name: string, night = false) => `/art/skylines/${name}${night ? "-night" : ""}.svg`;

/** A picture of a skyline as text, by day and at night. `more` are further styles. */
export const picture = (name: string, more = "") => `<i class="${styles.picture}" style="--day:url(${url(name)});--night:url(${url(name, true)});${more}"></i>`;

/** One that stays the same, whatever the time of day. */
export const layer = (address: string) => `<i class="${styles.picture}" style="--day:url(${address});--night:url(${address})"></i>`;

/** Turns pictures that are in the page to one time of day, whatever the page says, or lets them follow the page again. */
export function fix(place: Element, night: boolean | null) {
  for (const { style } of place.querySelectorAll<HTMLElement>(`.${styles.picture}`)) {
    const day = style.getPropertyValue("--day").replace("-night.svg", ".svg");
    const dark = day.replace(".svg", "-night.svg");
    style.setProperty("--day", night ? dark : day);
    style.setProperty("--night", night === false ? day : dark);
  }
}

/** Milliseconds a skyline waits for a picture. */
const LIMIT = 6000;

/** Every picture that has come, kept so that the browser keeps it too. One that failed is asked for again the next time. */
const kept = new Map<string, HTMLImageElement>();
const asked = new Map<string, Promise<boolean>>();

/** The picture is there. */
export const has = (address: string) => kept.has(address);

/** Settles with whether the picture has come, however long that takes. Not every browser can decode an SVG ahead, so that alone is no failure. */
export function come(address: string) {
  if (kept.has(address)) return Promise.resolve(true);
  const known = asked.get(address);
  if (known) return known;
  const image = new Image();
  const came = new Promise<boolean>((done) => {
    image.onload = () => done(true);
    image.onerror = () => done(false);
  }).then(async (good) => {
    if (good) {
      await image.decode().catch(() => {});
      kept.set(address, image);
    }
    if (asked.get(address) === came) asked.delete(address);
    return good;
  });
  image.src = address;
  asked.set(address, came);
  return came;
}

/** The same, but one that takes too long counts as failed. It is asked for anew the next time, and is kept if it comes after all. */
export async function fetchPicture(address: string) {
  const good = await within(LIMIT, come(address));
  if (good === undefined) asked.delete(address);
  return good ?? false;
}
