// The palette, read from the two :root blocks in src/app/globals.css, day and night. Both lints use it, so a colour is written down once.
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const roots = [...css.matchAll(/^:root[^{]*\{([^}]*)\}/gm)].map(([, rules]) => rules).join("\n");

/** As written there, without the "#". */
export const palette = [...new Set([...roots.matchAll(/#([0-9a-f]{3,8})\b/gi)].map(([, hex]) => hex.toLowerCase()))];
if (!palette.length) throw new Error("No colours found in the :root blocks of src/app/globals.css.");
