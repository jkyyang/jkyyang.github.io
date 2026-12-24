// Opens the built site in Chrome at every size in DESIGN.md and checks what a visitor really sees.
// Run `npm run build` first. `node scripts/design-lint.mjs --self-test` plants faults and expects each to be caught.
import { spawn } from "node:child_process";
import { readdirSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { readFile } from "node:fs/promises";
import http from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";

const OUT = new URL("../out", import.meta.url).pathname;
const SIZES = [[1215, 756], [1440, 900], [1288, 700], [1142, 720], [1280, 593], [1920, 1000], [2560, 1300], [1024, 768], [820, 1180], [390, 844], [390, 664], [320, 640]];
const CHROME = [process.env.CHROME, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].find((path) => path && existsSync(path));
const TYPES = { html: "text/html", css: "text/css", js: "text/javascript", svg: "image/svg+xml", json: "application/json", webp: "image/webp", png: "image/png", woff2: "font/woff2" };
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** Runs inside the page. Returns one line per broken rule. */
function inspect() {
  const PALETTE = ["255,255,255", "15,91,208", "43,122,82", "14,26,48", "195,214,243", "198,221,209", "77,88,107", "93,104,125", "213,218,227", "228,239,248",
    "169,182,204", "143,157,181", "42,58,87", "26,42,72", "125,176,255", "95,196,147", "39,71,120", "36,84,67", "11,31,75", "31,95,64"]; // the night, src/app/globals.css
  const found = new Set();
  const label = (el) => {
    const text = (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 32);
    return `<${el.tagName.toLowerCase()}> "${text || el.getAttribute("class") || el.getAttribute("src") || ""}"`;
  };
  const say = (rule, el, detail) => found.add(`${rule}: ${label(el)} ${detail}`);
  const rgba = (colour) => (colour.match(/[\d.]+/g) || []).map(Number);
  const seen = (el) => {
    const box = el.getBoundingClientRect();
    return box.width > 1 && box.height > 1 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  const light = ([r, g, b]) => {
    const [x, y, z] = [r, g, b].map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * x + 0.7152 * y + 0.0722 * z;
  };
  const mix = (top, under) => {
    const a = top[3] ?? 1;
    return [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a));
  };
  const behind = (el) => {
    const layers = [];
    for (let at = el; at; at = at.parentElement) {
      // The game's boxes are drawn in ::before, over the element's own background.
      const colours = ["::before", null].map((part) => {
        const css = getComputedStyle(at, part);
        const covers = !part || (css.content !== "none" && css.position === "absolute" && parseFloat(css.width) > at.clientWidth * 0.9 && parseFloat(css.height) > at.clientHeight * 0.8);
        return covers ? rgba(css.backgroundColor) : [0, 0, 0, 0];
      });
      for (const colour of colours) if ((colour[3] ?? 1) > 0) layers.push(colour);
      if (colours.some((colour) => (colour[3] ?? 1) === 1)) break;
    }
    return layers.reverse().reduce((under, top) => mix(top, under), [255, 255, 255]);
  };

  const all = [...document.body.querySelectorAll("*")].filter((el) => !el.closest("svg, script, style, noscript, next-route-announcer") && seen(el));
  const words = [];
  for (const el of all) {
    const css = getComputedStyle(el);
    if (css.boxShadow !== "none" || css.textShadow !== "none") say("shadow", el, "has a shadow");
    if (/gradient/.test(css.backgroundImage)) say("gradient", el, "has a gradient");
    if (/underline/.test(css.textDecorationLine)) say("underline", el, "is underlined");
    const box = el.getBoundingClientRect();
    if (parseFloat(css.borderTopLeftRadius) > 0 && box.width > box.height * 1.3 && css.backgroundColor !== "rgba(0, 0, 0, 0)" && el.textContent.trim()) say("pill", el, "has rounded corners");
    for (const [name, value, on] of [["background", css.backgroundColor, true], ["border", css.borderTopColor, parseFloat(css.borderTopWidth) > 0]]) {
      const colour = rgba(value);
      if (on && (colour[3] ?? 1) > 0 && !PALETTE.includes(colour.slice(0, 3).join())) say("palette", el, `${name} ${value}`);
    }
    if (el.tagName === "IMG") {
      if (el.complete && !el.naturalWidth) say("picture", el, "did not load");
      if (!el.hasAttribute("alt")) say("picture", el, "has no alt");
    }

    // A list that scrolls sideways may go on past the window.
    const slides = (node) => {
      for (let box = node.parentElement; box && box !== document.body; box = box.parentElement)
        if (/auto|scroll/.test(getComputedStyle(box).overflowX) && box.scrollWidth > box.clientWidth) return true;
      return false;
    };
    const own = [...el.childNodes].filter((node) => node.nodeType === 3 && node.data.trim());
    if (!own.length || el.closest("[aria-hidden=true], .sr-only")) continue;
    const size = parseFloat(css.fontSize);
    const colour = rgba(css.color);
    if (size < 14) say("small text", el, `${size}px, at least 14`);
    if (!(el.closest(".panel, .map, .order, dialog") ? /barlow|jersey/i : /barlow/i).test(css.fontFamily)) say("font", el, css.fontFamily);
    if (!PALETTE.includes(colour.slice(0, 3).join())) say("palette", el, `text ${css.color}`);
    const under = behind(el);
    const [a, b] = [light(mix(colour, under)), light(under)].sort((x, y) => y - x);
    const contrast = (a + 0.05) / (b + 0.05);
    const needed = size >= 24 || (size >= 18.66 && css.fontWeight >= 700) ? 3 : 4.5;
    if (contrast < needed) say("contrast", el, `${contrast.toFixed(2)}, at least ${needed}`);
    if (/hidden|clip/.test(css.overflowX) && el.scrollWidth > el.clientWidth + 1) say("cut off", el, "does not fit its box");
    for (const node of own) {
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) {
        if (!el.closest("[data-long]") && !slides(el) && (rect.left < -1 || rect.right > innerWidth + 1)) say("cut off", el, "runs past the side of the window");
        words.push({ el, rect });
      }
    }
  }
  // Labels on the map may cross; everything else keeps clear.
  const fixed = words.filter(({ el }) => !el.closest(".map, .order, header, nav, .panel, dialog"));
  fixed.forEach(({ el, rect }, i) => {
    for (const other of fixed.slice(i + 1)) {
      if (el === other.el || el.contains(other.el) || other.el.contains(el)) continue;
      const x = Math.min(rect.right, other.rect.right) - Math.max(rect.left, other.rect.left);
      const y = Math.min(rect.bottom, other.rect.bottom) - Math.max(rect.top, other.rect.top);
      if (x > 2 && y > Math.min(rect.height, other.rect.height) * 0.35) say("overlap", el, `lies on ${label(other.el)}`);
    }
  });
  if (document.documentElement.scrollWidth > innerWidth) found.add("sideways: the page scrolls sideways");
  if (innerWidth >= 1024)
    for (const screen of document.querySelectorAll("[data-screen]")) {
      const { height } = screen.getBoundingClientRect();
      const room = innerHeight - parseFloat(getComputedStyle(screen).scrollMarginTop);
      // The timeline runs down the page until the window is wide enough for it.
      if (screen.id === "experience" && innerWidth < 1100) continue;
      if (height > room + 8) found.add(`too tall: ${screen.id || "work"} needs ${Math.round(height)}px and has ${Math.round(room)}px`);
    }

  const controls = all.filter((el) => el.matches("a[href], button, input, textarea") && !el.closest(".map"));
  for (const el of controls) {
    if (!(el.getAttribute("aria-label") || el.textContent.trim() || el.labels?.length || el.querySelector("img[alt]:not([alt=''])"))) say("name", el, "has no name for a screen reader");
    const inText = el.matches("a") && el.closest("p, dd, li")?.textContent.trim() !== el.textContent.trim();
    if (innerWidth < 600 && !inText && el.getBoundingClientRect().height < 32) say("tap size", el, `${Math.round(el.getBoundingClientRect().height)}px high, at least 32`);
  }
  for (const el of controls.filter((node) => node.matches("a, button") && getComputedStyle(node).display === "flex")) {
    const inside = document.createRange();
    inside.selectNodeContents(el);
    const text = inside.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    if (text.right > box.right - 4 || text.left < box.left) say("spill", el, `${Math.round(text.width)}px of content in ${Math.round(box.width)}px`);
  }
  // Controls side by side: one height, one middle, one gap. The landscape's handle is as high as the screen and stands in no row.
  const beside = controls.filter((el) => el.getAttribute("aria-label") !== "Open the game");
  for (const parent of new Set(beside.map((el) => (el.parentElement.matches("li") ? el.parentElement.parentElement : el.parentElement)))) {
    const boxes = beside.filter((el) => (el.parentElement.matches("li") ? el.parentElement.parentElement : el.parentElement) === parent).map((el) => ({ el, box: el.getBoundingClientRect() }));
    const row = boxes.filter(({ box }) => Math.abs(box.top + box.height / 2 - boxes[0].box.top - boxes[0].box.height / 2) < boxes[0].box.height / 2);
    if (row.length < 2) continue;
    row.sort((a, b) => a.box.left - b.box.left);
    const heights = row.map(({ box }) => box.height);
    if (Math.max(...heights) - Math.min(...heights) > 1) say("row", parent, `heights ${heights.map(Math.round)}`);
    // A wide gap parts two groups, as between the name and the links in the bar.
    const gaps = row.slice(1).map(({ box }, i) => box.left - row[i].box.right).filter((gap) => gap < 200);
    if (Math.max(...gaps) - Math.min(...gaps) > 1.5) say("row", parent, `gaps ${gaps.map(Math.round)}`);
  }
  // Section headings share one size, and on a computer one left edge.
  const headings = all.filter((el) => el.matches("section h2") && !el.closest(".panel, dialog, section + section"));
  const textLeft = (el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return range.getBoundingClientRect().left;
  };
  for (const [what, value] of [["size", (el) => getComputedStyle(el).fontSize], ["left edge", (el) => (innerWidth < 1100 ? "" : `${Math.round(textLeft(el))}px`)]]) {
    const values = new Map(headings.map((el) => [el.textContent.trim(), value(el)]));
    if (new Set(values.values()).size > 1) found.add(`headings: ${what} differs, ${[...values].map(([name, v]) => `${name} ${v}`).join(", ")}`);
  }
  // Projects and papers: no counts, no boxes or colour bands, and a year on each, oldest first.
  for (const el of all.filter((node) => node.matches("section h2") && !node.closest(".panel, dialog"))) if (/\d/.test(el.textContent)) say("count", el, "has a number in it");
  for (const el of all.filter((node) => node.matches("[data-work] li, [data-work] li h3, [data-work] li dl"))) {
    const css = getComputedStyle(el);
    if (parseFloat(css.borderTopWidth) > 0 || !/, 0\)$/.test(css.backgroundColor)) say("box", el, "has a border or a colour band");
  }
  for (const list of document.querySelectorAll("[data-work] section ul")) {
    let before = 0;
    for (const item of list.children) {
      const year = Number(item.querySelector("p")?.textContent.match(/\d{4}(?!.*\d{4})/)?.[0]);
      if (!year) say("time order", item, "has no year at its station");
      else if (year < before) say("time order", item, `${year} comes after ${before}`);
      before = year || before;
    }
  }
  let last = 0;
  for (const el of all.filter((node) => node.matches("h1, h2, h3, h4"))) {
    const level = Number(el.tagName[1]);
    if (last && level > last + 1) say("heading order", el, `h${level} after h${last}`);
    last = level;
  }
  const panel = new Set(all.filter((el) => el.closest(".panel") && [...el.childNodes].some((node) => node.nodeType === 3 && node.data.trim())).map((el) => getComputedStyle(el).fontSize));
  const extra = [...panel].filter((size) => !["30px", "20px", "16px", "14px"].includes(size));
  if (extra.length) found.add(`panel type: ${extra} besides 30, 20, 16 and 14`);
  return [...found];
}

/** Presses Pause and expects nothing beside it to move. */
async function steady() {
  const button = [...document.querySelectorAll("button")].find((el) => /^(Pause|Play)$/.test(el.textContent.trim()));
  if (!button) return ["steady: no Pause button found"];
  const places = () => [...button.parentElement.children].map((el) => [el.getBoundingClientRect().left, el.getBoundingClientRect().width].map(Math.round).join("+")).join(" ");
  const before = places();
  button.click();
  await new Promise((done) => setTimeout(done, 80));
  const after = places();
  button.click();
  return before === after ? [] : [`steady: controls move when Pause is pressed, ${before} then ${after}`];
}

/** Presses the sun or moon and expects the page to change, to remember it, and to change back. */
async function turns() {
  const button = document.querySelector('[aria-label="Night mode"]');
  if (!button) return ["night: no switch found"];
  const now = () => getComputedStyle(document.body).backgroundColor;
  const pause = () => new Promise((done) => setTimeout(done, 80));
  const before = now();
  button.click();
  await pause();
  const found = [];
  if (now() === before) found.push("night: the switch does not change the page");
  if (localStorage.getItem("night") !== (document.documentElement.hasAttribute("data-night") ? "on" : "off")) found.push("night: the choice is not remembered");
  button.click();
  await pause();
  if (now() !== before) found.push("night: the switch does not change the page back");
  localStorage.removeItem("night");
  return found;
}

/** Sends a train back along the timeline and expects the solid colour to end at its front. Needs motion. */
async function follows() {
  const pause = (ms) => new Promise((done) => setTimeout(done, ms));
  const zone = document.querySelector("[data-run]").parentElement.parentElement;
  document.querySelector('nav a[href="#experience"]').click();
  await pause(6500);
  const found = [];
  const check = (when) => {
    for (const line of ["study", "work"]) {
      const front = Math.max(...[...zone.querySelectorAll(`[data-car=${line}]`)].map((car) => car.getBoundingClientRect().right));
      for (const fill of zone.querySelectorAll(`[data-run=${line}]`)) {
        const solid = fill.getBoundingClientRect();
        const whole = fill.parentElement.getBoundingClientRect();
        const wanted = Math.min(Math.max(front, whole.left), whole.right);
        if (Math.abs(solid.right - wanted) > 12) found.push(`fill: ${line} track ${when} is solid to ${Math.round(solid.right)}, its train is at ${Math.round(wanted)}`);
      }
    }
  };
  check("at rest");
  const box = zone.getBoundingClientRect();
  const at = { clientX: box.left + box.width * 0.36, clientY: box.top + (box.width / 900) * 30, bubbles: true, button: 0, pointerId: 1, pointerType: "mouse" };
  const trainAt = () => zone.querySelector("[data-car=study]").getBoundingClientRect().left - zone.getBoundingClientRect().left;
  const before = trainAt();
  zone.dispatchEvent(new PointerEvent("pointerdown", at));
  zone.dispatchEvent(new PointerEvent("pointerup", at));
  await pause(2600);
  if (trainAt() > before - 50) found.push("fill: a click on the line does not send the train back");
  check("after going back");
  return found;
}

/** Scrolls the tall timeline down and back up, and expects the train, its solid track and the crests to go along both ways. Needs motion and a phone. */
async function returns() {
  const pause = (ms) => new Promise((done) => setTimeout(done, ms));
  const zone = document.querySelector("#experience");
  const cars = [...zone.querySelectorAll("[data-car]")].filter((car) => car.checkVisibility());
  const bars = [...zone.querySelectorAll("[data-bar]")];
  const state = () => ({
    train: Math.max(...cars.map((car) => car.getBoundingClientRect().bottom)) - zone.getBoundingClientRect().top,
    solid: bars.reduce((sum, bar) => sum + bar.getBoundingClientRect().height, 0),
    closed: zone.querySelectorAll("[data-closed]").length,
  });
  const goTo = async (part) => {
    const { top, height } = zone.getBoundingClientRect();
    scrollTo({ top: scrollY + top + (height - innerHeight) * part, behavior: "instant" });
    await pause(2500);
    return state();
  };
  document.documentElement.style.scrollSnapType = "none";
  const first = await goTo(0.1);
  const far = await goTo(0.9);
  const back = await goTo(0.1);
  const found = [];
  if (far.train < first.train + 300) found.push("back: the train does not run down with the page");
  for (const [name, value] of Object.entries(first)) if (Math.abs(back[name] - value) > 12) found.push(`back: after scrolling back, ${name} is ${Math.round(back[name])} and was ${Math.round(value)}`);
  return found;
}

/** Expects clear space at both ends of every vehicle, so that none is cut when all of it rolls by. */
async function whole(names) {
  const found = [];
  await Promise.all(
    names.map(async (name) => {
      const image = new Image();
      image.src = `/art/vehicles/${name}`;
      await image.decode();
      const canvas = Object.assign(document.createElement("canvas"), { width: image.naturalWidth, height: image.naturalHeight });
      const brush = canvas.getContext("2d");
      brush.drawImage(image, 0, 0);
      for (const [end, x] of [["left", 0], ["right", canvas.width - 1]]) {
        const inked = brush.getImageData(x, 0, 1, canvas.height).data.filter((value, i) => i % 4 === 3 && value > 40).length;
        if (inked > canvas.height * 0.1) found.push(`cut vehicle: ${name} runs into the ${end} edge of its picture`);
      }
    }),
  );
  return found;
}

/** One planted fault for each rule: [rule, code that plants it]. */
const H1 = 'document.querySelector("h1")';
/** What the page may cost. Sizes are in KB before compression. A slow build machine can't judge frames, so those count only elsewhere. */
const LIMITS = { busy: 0.5, frames: 50, scripts: 700, pictures: 1800, elements: 2000 };

/** Holds a page at rest, so that it can be measured. */
const STILL = `{const real=matchMedia;window.matchMedia=(query)=>query==="(update: fast)"?real("not all"):real(query);addEventListener("DOMContentLoaded",()=>document.head.insertAdjacentHTML("beforeend","<style>*{animation:none!important;transition:none!important}</style>"))}`;

/** Animations that run where nobody sees them. */
function unseen() {
  return document
    .getAnimations()
    .filter(({ playState, effect }) => playState === "running" && effect?.target && effect.getTiming().iterations === Infinity)
    .map(({ effect }) => effect.target)
    .filter((el) => {
      const { top, bottom, left, right } = el.getBoundingClientRect();
      return bottom <= 0 || top >= innerHeight || right <= 0 || left >= innerWidth;
    })
    .map((el) => `speed: ${el.tagName.toLowerCase()}.${el.className || el.parentElement.className} keeps moving off the screen`);
}

/** Visits every screen and measures how hard the page works while nobody touches it. */
async function speed({ run, send }, ids = ["game", "about", "experience", "projects", "contact"]) {
  const found = new Set();
  const seen = [];
  const busyTime = async () => (await send("Performance.getMetrics")).metrics.find(({ name }) => name === "TaskDuration").value;
  await send("Performance.enable");
  for (const id of ids) {
    // The game has no station on the bar, so this makes its own link.
    await run(`{const link=document.body.appendChild(document.createElement("a"));link.href="#${id}";link.click();link.remove()}`);
    await wait(1500);
    for (const line of await run(`(${unseen})()`)) found.add(line);
    const before = await busyTime();
    const frames = await run("new Promise((done)=>{let n=0;const from=performance.now();const tick=(now)=>{n++;now-from<1500?requestAnimationFrame(tick):done(Math.round(n*1000/(now-from)))};requestAnimationFrame(tick)})");
    const busy = ((await busyTime()) - before) / 1.5;
    seen.push(`${id} ${frames} fps, ${Math.round(busy * 100)}% busy`);
    if (busy > LIMITS.busy) found.add(`speed: ${id} keeps the page busy, at most ${LIMITS.busy * 100}% of the time`);
    if (frames < LIMITS.frames && !process.env.CI) found.add(`speed: ${id} draws under ${LIMITS.frames} frames a second`);
  }
  const size = await run('(()=>{const all=performance.getEntriesByType("resource"),kb=(test)=>Math.round(all.filter(({name})=>test.test(name)).reduce((sum,{decodedBodySize})=>sum+decodedBodySize,0)/1024);return {scripts:kb(/\\.js/),pictures:kb(/\\.(svg|png|webp|jpe?g)/),elements:document.querySelectorAll("*").length}})()');
  for (const [name, value] of Object.entries(size)) if (value > LIMITS[name]) found.add(`speed: ${value} of ${name}, at most ${LIMITS[name]}`);
  seen.push(Object.entries(size).map(([name, value]) => `${name} ${value}`).join(", "));
  return { found: [...found], seen };
}

const FAULTS = [
  ["shadow", `${H1}.style.boxShadow="0 0 4px #000"`],
  ["gradient", `${H1}.style.backgroundImage="linear-gradient(#fff,#000)"`],
  ["underline", `${H1}.style.textDecoration="underline"`],
  ["pill", `Object.assign(${H1}.style,{borderRadius:"20px",background:"#0f5bd0"})`],
  ["palette", `${H1}.style.color="#a00000"`],
  ["small text", `${H1}.style.fontSize="11px"`],
  ["font", `${H1}.style.fontFamily="Georgia"`],
  ["contrast", `${H1}.style.color="#c3d6f3"`],
  ["too tall", `document.querySelector("#about dl").style.marginTop="500px"`],
  ["cut off", `Object.assign(${H1}.style,{width:"40px",overflow:"hidden",whiteSpace:"nowrap"})`],
  ["overlap", `${H1}.style.transform="translateY(60px)"`],
  ["sideways", `${H1}.style.width="4000px"`],
  ["picture", `document.querySelector("section img").removeAttribute("alt")`],
  ["name", `document.querySelector(".panel button").textContent=""`],
  ["row", `document.querySelectorAll("section li a")[1].style.marginLeft="9px"`],
  ["headings", `document.querySelector("#experience h2").style.fontSize="50px"`],
  ["heading order", `${H1}.outerHTML="<h4>Jack</h4>"`],
  ["panel type", `document.querySelector(".panel-name").style.fontSize="19px"`],
  ["spill", `document.querySelectorAll("section li a")[1].style.width="60px"`],
  ["steady", `document.querySelector(".panel-actions").style.display="flex"`],
  ["count", `document.querySelector("#projects h2").textContent="Projects 2"`],
  ["box", `document.querySelector("[data-work] li").style.border="1px solid #d5dae3"`],
  ["time order", `document.querySelector("[data-work] ul").append(document.querySelector("[data-work] li"))`],
  ["fill", `document.head.append(Object.assign(document.createElement("style"),{textContent:"[data-run]{transform:none!important}"}))`],
  ["back", `document.head.append(Object.assign(document.createElement("style"),{textContent:"#experience [data-car]{transform:none!important}"}))`, true],
  ["night", `{const el=document.querySelector('[aria-label="Night mode"]');el.replaceWith(el.cloneNode(true))}`],
  ["tap size", `Object.assign(document.querySelector(".panel-actions button").style,{height:"20px"})`, true],
];

async function main() {
  if (!CHROME) throw new Error("Chrome was not found. Set CHROME to its path.");
  if (!existsSync(join(OUT, "index.html"))) throw new Error("Nothing is built. Run `npm run build` first.");
  const server = http.createServer(async (request, response) => {
    const path = decodeURIComponent(request.url.split("?")[0]);
    try {
      const body = await readFile(join(OUT, path === "/" ? "index.html" : path));
      response.writeHead(200, { "content-type": TYPES[path === "/" ? "html" : path.split(".").pop()] || "text/plain" }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const site = `http://127.0.0.1:${server.address().port}/`;
  const profile = mkdtempSync(join(tmpdir(), "design-lint-"));
  const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  try {
    const port = await new Promise((done, fail) => {
      let log = "";
      setTimeout(() => fail(new Error(`Chrome did not start. ${log}`)), 20000).unref();
      chrome.stderr.on("data", (part) => {
        log += part;
        const match = log.match(/ws:\/\/127\.0\.0\.1:(\d+)/);
        if (match) done(match[1]);
      });
    });

    /** A fresh tab at one size, with the leaderboard and messages answered locally. */
    const open = async (width, height, motion = false, night = false) => {
      const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
      const socket = new WebSocket(target.webSocketDebuggerUrl);
      await new Promise((done) => (socket.onopen = done));
      const waiting = new Map();
      const errors = [];
      let id = 0;
      socket.onmessage = ({ data }) => {
        const message = JSON.parse(data);
        if (message.id) waiting.get(message.id)(message.result);
        else if (message.method === "Runtime.exceptionThrown") errors.push(`script error: ${message.params.exceptionDetails.exception?.description?.split("\n")[0]}`);
      };
      const send = (method, params = {}) => new Promise((done) => (waiting.set(++id, done), socket.send(JSON.stringify({ id, method, params }))));
      const run = async (expression) => {
        const answer = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
        if (answer.exceptionDetails) throw new Error(answer.exceptionDetails.exception?.description);
        return answer.result.value;
      };
      await Promise.all([send("Runtime.enable"), send("Page.enable")]);
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: motion ? "no-preference" : "reduce" }, { name: "prefers-color-scheme", value: night ? "dark" : "light" }] });
      await send("Page.addScriptToEvaluateOnNewDocument", {
        source: `${motion ? "" : STILL}{const real=fetch;window.fetch=(url,...rest)=>String(url).includes("/api/")?Promise.resolve(new Response(String(url).includes("scores")?'[{"name":"Alex","city":"Toronto","country":"CA","score":5200}]':'{"sent":true}')):real(url,...rest)}`,
      });
      await send("Page.navigate", { url: `${site}#game` });
      for (let i = 0; i < 100 && !(await run('document.readyState==="complete"&&!!document.querySelector(".order")')); i++) await wait(100);
      await run('Promise.all([document.fonts.ready,...[...document.images].map((image)=>(image.loading="eager",image.decode().catch(()=>{})))]).then(()=>0)');
      await wait(300);
      const close = async () => {
        socket.close();
        await fetch(`http://127.0.0.1:${port}/json/close/${target.id}`);
      };
      return { run, send, close, errors };
    };
    const look = async (tab) => [...(await tab.run(`(${inspect})()`)), ...(await tab.run(`(${steady})()`)), ...(await tab.run(`(${turns})()`))];

    if (process.argv.includes("--self-test")) {
      let missed = 0;
      const cars = await open(1440, 900, true);
      await cars.run(`{const draw=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(image,x,y){draw.call(this,image,x-200,y)}}`);
      const cut = (await cars.run(`(${whole})(["cn.svg"])`)).length > 0;
      if (!cut) missed++;
      console.log(`${cut ? "caught" : "MISSED"}  cut vehicle`);
      await cars.close();
      for (const [name, fault] of [
        ["off the screen", '{const el=document.body.appendChild(document.createElement("i"));el.style.cssText="position:fixed;left:-500px";el.animate([{opacity:0},{opacity:1}],{duration:500,iterations:Infinity})}'],
        ["busy", "setInterval(()=>{const from=performance.now();while(performance.now()-from<80);},100)"],
      ]) {
        const tab = await open(1440, 900, true);
        await tab.run(fault);
        const caught = (await speed(tab, ["about"])).found.some((line) => line.includes(name));
        if (!caught) missed++;
        console.log(`${caught ? "caught" : "MISSED"}  speed, ${name}`);
        await tab.close();
      }
      for (const [rule, fault, phone] of FAULTS) {
        const moving = { fill: follows, back: returns }[rule];
        const tab = await open(...(phone ? [390, 844] : [1440, 900]), Boolean(moving));
        const before = new Set(moving ? [] : await look(tab));
        await tab.run(`{${fault}}`);
        const caught = (moving ? await tab.run(`(${moving})()`) : await look(tab)).some((line) => line.startsWith(`${rule}:`) && !before.has(line));
        if (!caught) missed++;
        console.log(`${caught ? "caught" : "MISSED"}  ${rule}`);
        await tab.close();
      }
      return missed;
    }

    const problems = new Map();
    const note = (lines, where) => lines.forEach((line) => problems.set(line, [...(problems.get(line) || []), where]));
    const moving = await open(1440, 900, true);
    const vehicles = readdirSync(join(OUT, "art/vehicles")).filter((name) => name.endsWith(".svg"));
    note(await moving.run(`(${whole})(${JSON.stringify(vehicles)})`), "public/art/vehicles");
    note(await moving.run(`(${follows})()`), "1440x900, moving");
    const { found, seen } = await speed(moving);
    note(found, "1440x900, moving");
    note(moving.errors, "1440x900, moving");
    await moving.close();
    for (const [width, height] of [[390, 844], [820, 1180]]) {
      const tab = await open(width, height, true);
      note(await tab.run(`(${returns})()`), `${width}x${height}, moving`);
      note(tab.errors, `${width}x${height}, moving`);
      await tab.close();
    }
    /** One size, by day or at night. */
    const check = async (width, height, night) => {
      const where = `${width}x${height}${night ? ", night" : ""}`;
      const tab = await open(width, height, false, night);
      if ((await tab.run('document.documentElement.hasAttribute("data-night")')) !== night) note(["night: the page does not follow the system"], where);
      note(await look(tab), where);
      await tab.run('[...document.querySelectorAll("button")].find((el)=>el.textContent.trim()==="New game")?.click()');
      await wait(300);
      if (await tab.run('!document.querySelector("dialog[open]")')) note(["dialog: New game does not open the result"], where);
      note(await tab.run(`(${inspect})()`), where);
      note(tab.errors, where);
      await tab.close();
    };
    // Tabs of one browser share what the visitor chose, so day and night take turns.
    for (const [width, height] of SIZES) for (const night of [false, true]) await check(width, height, night);
    for (const [line, where] of problems) console.log(`${line}\n    at ${[...new Set(where)].join(", ")}`);
    console.log(seen.join("\n"));
    console.log(problems.size ? `\n${problems.size} design problems` : `No design problems at ${SIZES.length} sizes, by day and at night`);
    return problems.size;
  } finally {
    const gone = new Promise((done) => chrome.once("exit", done));
    chrome.kill();
    await gone;
    server.close();
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    } catch {
      // Chrome can still be writing its last files. They are in the temporary folder, so leave them.
    }
  }
}

process.exit((await main()) ? 1 : 0);
