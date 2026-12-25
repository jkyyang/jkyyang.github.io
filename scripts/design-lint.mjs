// Opens the built site in Chrome at every size in DESIGN.md and checks what a visitor really sees.
// Run `npm run build` first. `node scripts/design-lint.mjs --self-test` plants faults and expects each to be caught.
// The rules are in design-lint/page.mjs and the planted faults in design-lint/faults.mjs.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { readFile } from "node:fs/promises";
import http from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FAULTS } from "./design-lint/faults.mjs";
import { bays, clock, dense, focus, follows, forward, frames, inspect, lives, notice, play, reel, returns, scene, skylines, steady, tour, turns, unseen, whole } from "./design-lint/page.mjs";
import { palette } from "./palette.mjs";

const OUT = new URL("../out", import.meta.url).pathname;
const SIZES = [[1215, 756], [1440, 900], [1288, 700], [1142, 720], [1280, 593], [1920, 1000], [2560, 1300], [1024, 768], [820, 1180], [390, 844], [390, 664], [320, 640]];
const CHROME = [process.env.CHROME, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].find((path) => path && existsSync(path));
const TYPES = { html: "text/html", css: "text/css", js: "text/javascript", svg: "image/svg+xml", json: "application/json", webp: "image/webp", png: "image/png", woff2: "font/woff2" };
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const COLOURS = palette.map((hex) => (hex.length === 3 ? hex.replace(/./g, "$&$&") : hex).match(/../g).map((pair) => parseInt(pair, 16)).join());

const VISIT = new URL("../src/components/visit.tsx", import.meta.url);

/** The names of the fields a visit sends: `id` and `source` in `JSON.stringify({ id, source: ... })`. Null if nothing reports visits. */
function visitFields() {
  if (!existsSync(VISIT)) return null;
  const sent = readFileSync(VISIT, "utf8").match(/JSON\.stringify\(\{(.*?)\}\)/s)?.[1];
  if (!sent || sent.includes("...")) throw new Error("design-lint can't read what src/components/visit.tsx sends. Keep it one plain object.");
  return [...sent.matchAll(/(?:^|,)\s*(\w+)\s*(?=[:,]|$)/g)].map(([, field]) => field);
}

/** What the page may cost. Sizes are in KB before compression. The skylines of the night come once the page has settled, and are left out. The layers of an evening count only if one has fallen. A slow build machine can't judge frames, so those count only elsewhere. */
const LIMITS = { busy: 0.5, frames: 50, scripts: 700, pictures: 1800, elements: 2000 };

/** Holds a page at rest, so that it can be measured. */
const STILL = `{const real=matchMedia;window.matchMedia=(query)=>query==="(update: slow), (update: none)"?real("all"):real(query);addEventListener("DOMContentLoaded",()=>document.head.insertAdjacentHTML("beforeend","<style>*{animation:none!important;transition:none!important}</style>"))}`;

/** Visits every screen and measures how hard the page works while nobody touches it. */
async function speed({ run, send }, ids = ["game", "about", "experience", "projects", "contact"]) {
  const found = new Set();
  const seen = [];
  const busyTime = async () => (await send("Performance.getMetrics")).metrics.find(({ name }) => name === "TaskDuration").value;
  await send("Performance.enable");
  for (const id of ids) {
    // The game has no station on the bar, so this makes its own link.
    await run(`{const link=document.body.appendChild(document.createElement("a"));link.href="#${id}";link.click();link.remove()}`);
    if (id === "game") await run(`(${play})()`);
    await wait(1500);
    for (const line of await run(`(${unseen})()`)) found.add(line);
    const before = await busyTime();
    const frames = await run("new Promise((done)=>{let n=0;const from=performance.now();const tick=(now)=>{n++;now-from<1500?requestAnimationFrame(tick):done(Math.round(n*1000/(now-from)))};requestAnimationFrame(tick)})");
    const busy = ((await busyTime()) - before) / 1.5;
    seen.push(`${id} ${frames} fps, ${Math.round(busy * 100)}% busy`);
    if (busy > LIMITS.busy) found.add(`speed: ${id} keeps the page busy, at most ${LIMITS.busy * 100}% of the time`);
    if (frames < LIMITS.frames && !process.env.CI) found.add(`speed: ${id} draws under ${LIMITS.frames} frames a second`);
  }
  const size = await run('(()=>{const all=performance.getEntriesByType("resource"),kb=(test)=>Math.round(all.filter(({name})=>test.test(name)).reduce((sum,{decodedBodySize})=>sum+decodedBodySize,0)/1024);return {scripts:kb(/\\.js/),pictures:kb(/(?<!-night)\\.(svg|png|webp|jpe?g)/),elements:document.querySelectorAll("*").length}})()');
  for (const [name, value] of Object.entries(size)) if (value > LIMITS[name]) found.add(`speed: ${value} of ${name}, at most ${LIMITS[name]}`);
  seen.push(Object.entries(size).map(([name, value]) => `${name} ${value}`).join(", "));
  return { found: [...found], seen };
}

async function main() {
  if (!CHROME) throw new Error("Chrome was not found. Set CHROME to its path.");
  if (!existsSync(join(OUT, "index.html"))) throw new Error("Nothing is built. Run `npm run build` first.");
  const server = http.createServer(async (request, response) => {
    const asked = decodeURIComponent(request.url.split("?")[0]);
    // GitHub Pages finds simple.html for /simple too.
    const path = asked === "/" ? "/index.html" : asked === "/simple" ? "/simple.html" : asked;
    try {
      const body = await readFile(join(OUT, path));
      response.writeHead(200, { "content-type": TYPES[path.split(".").pop()] || "text/plain" }).end(body);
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
    const open = async (width, height, motion = false, night = false, at = "#game") => {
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
      await Promise.all([send("Runtime.enable"), send("Page.enable"), send("Emulation.setFocusEmulationEnabled", { enabled: true })]);
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: motion ? "no-preference" : "reduce" }, { name: "prefers-color-scheme", value: night ? "dark" : "light" }] });
      await send("Page.addScriptToEvaluateOnNewDocument", {
        source: `${motion ? "" : STILL}{const real=fetch;window.fetch=(url,...rest)=>String(url).includes("/api/")?Promise.resolve(new Response(String(url).includes("scores")?'[{"name":"Alex","city":"Toronto","country":"CA","score":5200}]':'{"sent":true}')):real(url,...rest)}`,
      });
      await send("Page.navigate", { url: site + at });
      for (let i = 0; i < 100 && !(await run('document.readyState==="complete"&&(!!document.querySelector("dialog[open] .leaders li")||location.pathname==="/simple")')); i++) await wait(100);
      await run('Promise.all([document.fonts.ready,...[...document.images].map((image)=>(image.loading="eager",image.decode().catch(()=>{})))]).then(()=>0)');
      await wait(300);
      const close = async () => {
        socket.close();
        await fetch(`http://127.0.0.1:${port}/json/close/${target.id}`);
      };
      return { run, send, close, errors };
    };
    const fields = visitFields();
    const read = (tab) => tab.run(`(${inspect})(${JSON.stringify(COLOURS)})`);
    const recorded = async (tab, sent = fields) => (sent ? tab.run(`(${notice})(${JSON.stringify(sent)})`) : []);
    /** What is true of every screen, and what only a round in play can show. */
    const screen = async (tab) => [...(await read(tab)), ...(await tab.run(`(${frames})()`)), ...(await tab.run(`(${focus})()`))];
    const look = async (tab) => {
      const found = [...(await screen(tab)), ...(await recorded(tab))];
      for (const rule of [skylines, steady, clock, bays, turns]) found.push(...(await tab.run(`(${rule})()`)));
      found.push(...(await tab.run(`(${tour})(${scene})`)));
      return [...found, ...(await tab.run(`(${dense})(${inspect}, ${JSON.stringify(COLOURS)})`))];
    };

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
      for (const [name, fault] of [
        ["words too long", 'document.querySelector("#papers ol").style.marginTop="100vh"'],
        ["wrong picture", '{const box=document.querySelector("#projects > div").lastElementChild;box.append(box.firstElementChild)}'],
      ]) {
        const tab = await open(1440, 900, false, false, "simple");
        await tab.run(`{${fault}}`);
        const caught = (await tab.run(`(${reel})(${inspect}, ${JSON.stringify(COLOURS)})`)).some((line) => line.startsWith("reel:"));
        if (!caught) missed++;
        console.log(`${caught ? "caught" : "MISSED"}  reel, ${name}`);
        await tab.close();
      }
      const visit = await open(1440, 900);
      const unknown = (await recorded(visit, [...fields, "clicks"])).some((line) => line.includes('"clicks"'));
      if (!unknown) missed++;
      console.log(`${unknown ? "caught" : "MISSED"}  notice, a new field`);
      await visit.close();
      for (const [rule, fault, phone] of FAULTS) {
        const moving = { fill: follows, back: returns, "scene moves": `${lives})(${scene}` }[rule];
        const tab = await open(...(phone ? [390, 844] : [1440, 900]), Boolean(moving));
        if (!moving) await tab.run(`(${play})()`);
        const before = new Set(moving ? [] : await look(tab));
        await tab.run(`{${fault}}`);
        const caught = (moving ? await tab.run(typeof moving === "string" ? `(${moving})` : `(${moving})()`) : await look(tab)).some((line) => line.startsWith(`${rule.split(" moves")[0]}:`) && !before.has(line));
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
    note(await moving.run(`(${lives})(${scene})`), "1440x900, moving");
    const { found, seen } = await speed(moving);
    note(found, "1440x900, moving");
    note(moving.errors, "1440x900, moving");
    await moving.close();
    for (const [width, height] of [[390, 844], [820, 1180]]) {
      const tab = await open(width, height, true);
      note(await tab.run(`(${returns})()`), `${width}x${height}, moving`);
      note(await tab.run(`(${lives})(${scene})`), `${width}x${height}, moving`);
      note(tab.errors, `${width}x${height}, moving`);
      await tab.close();
    }
    /** One size, by day or at night. */
    const check = async (width, height, night) => {
      const where = `${width}x${height}${night ? ", night" : ""}`;
      const tab = await open(width, height, false, night);
      if ((await tab.run('document.documentElement.hasAttribute("data-night")')) !== night) note(["night: the page does not follow the system"], where);
      // The start, the game with its orders, its last hours, and the result.
      if (await tab.run('!document.querySelector("dialog[open] #player")')) note(["dialog: the game does not ask for a nickname first"], where);
      note(await screen(tab), where);
      await tab.run(`(${play})()`);
      if (await tab.run('!!document.querySelector("dialog")||!document.querySelector(".order")')) note(["dialog: the game does not start"], where);
      note(await look(tab), where);
      await tab.run(`(${forward})(15)`);
      if (await tab.run('!document.querySelector("[role=timer][data-last]")')) note(["clock: the last fifteen hours are not marked"], where);
      note(await screen(tab), where);
      await tab.run(`(${forward})(0)`);
      if (await tab.run('!document.querySelector("dialog[open]")')) note(["dialog: the end does not open the result"], where);
      note(await screen(tab), where);
      note(tab.errors, where);
      await tab.close();
    };
    /** The simple page at one size. */
    const second = async (width, height, night) => {
      const where = `simple, ${width}x${height}${night ? ", night" : ""}`;
      const tab = await open(width, height, false, night, "simple");
      note(await tab.run(`(${reel})(${inspect}, ${JSON.stringify(COLOURS)})`), where);
      note(await recorded(tab), where);
      note(tab.errors, where);
      await tab.close();
    };
    // Tabs of one browser share what the visitor chose, so day and night take turns.
    for (const [width, height] of SIZES) for (const night of [false, true]) {
      await check(width, height, night);
      await second(width, height, night);
    }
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
