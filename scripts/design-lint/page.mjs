// The rules. Each function here is sent to Chrome as text and runs inside the page, so it can use nothing from outside itself.
// Each returns one line for everything it finds, "rule: what is wrong".

/** Everything that can be read off a page at rest. `palette` holds the colours as "r,g,b". */
export function inspect(palette) {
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
      // The sign on About is drawn in ::before, over the element's own background.
      const colours = ["::before", null].map((part) => {
        const css = getComputedStyle(at, part);
        const covers = !part || (css.content !== "none" && css.position === "absolute" && parseFloat(css.width) > at.clientWidth * 0.8 && parseFloat(css.height) > at.clientHeight * 0.8);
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
      if (on && (colour[3] ?? 1) > 0 && !palette.includes(colour.slice(0, 3).join())) say("palette", el, `${name} ${value}`);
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
    if (!(el.closest(".game") ? /^\W*(__)?jersey/i : /barlow/i).test(css.fontFamily)) say("font", el, css.fontFamily);
    if (!palette.includes(colour.slice(0, 3).join())) say("palette", el, `text ${css.color}`);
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
  // Labels on the map may cross; everything else keeps clear of what lies on the same layer: the page, the game or a board over it.
  const fixed = words.filter(({ el }) => !el.closest(".signs, nav, header:not(.top)"));
  const layer = (el) => el.closest("dialog, .game");
  fixed.forEach(({ el, rect }, i) => {
    for (const other of fixed.slice(i + 1)) {
      if (layer(el) !== layer(other.el)) continue;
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
      // Words, pictures and controls reach the foot of the screen, and scenery alone fills no band under them. Nor is any band left to plain air.
      const { top, bottom } = screen.getBoundingClientRect();
      const inside = (list) => list.filter(({ el }) => screen.contains(el)).map(({ el, rect }) => rect || el.getBoundingClientRect());
      const content = inside([...words, ...all.filter((el) => el.matches("img, button, input, textarea") && !el.closest("[aria-hidden=true]")).map((el) => ({ el }))]);
      const drawn = inside([...all.filter((el) => !el.childElementCount || (el.matches("[aria-hidden=true]") && el.querySelector("img"))), ...document.querySelectorAll("svg")].map((el) => ({ el })));
      // On About the train runs along the foot under the words, so they reach down to it.
      const rail = screen.querySelector("[data-rail]");
      const foot = rail ? Math.min(bottom, rail.getBoundingClientRect().top) : bottom;
      const under = foot - Math.max(...content.map((rect) => rect.bottom));
      let air = 0;
      let at = top;
      for (const rect of [...content, ...drawn].sort((a, b) => a.top - b.top)) {
        air = Math.max(air, Math.min(rect.top, bottom) - at);
        at = Math.max(at, rect.bottom);
      }
      const band = Math.max(under, air, bottom - at);
      if (band > height / 10) found.add(`dead band: ${screen.id || "work"} has ${Math.round(band)}px ${band > under ? "of plain air" : "under its content"}, at most a tenth of ${Math.round(height)}px`);
    }

  const controls = all.filter((el) => el.matches("a[href], button, input, textarea"));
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
  // Controls side by side: one height, one middle, one gap.
  for (const parent of new Set(controls.map((el) => (el.parentElement.matches("li") ? el.parentElement.parentElement : el.parentElement)))) {
    const boxes = controls.filter((el) => (el.parentElement.matches("li") ? el.parentElement.parentElement : el.parentElement) === parent).map((el) => ({ el, box: el.getBoundingClientRect() }));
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
  const headings = all.filter((el) => el.matches("section h2") && !el.closest("dialog, section + section"));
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
  for (const el of all.filter((node) => node.matches("section h2") && !node.closest("dialog"))) if (/\d/.test(el.textContent)) say("count", el, "has a number in it");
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
  // The first heading is an h1, and no level is skipped on the way down.
  let last = 0;
  for (const el of all.filter((node) => node.matches("h1, h2, h3, h4"))) {
    const level = Number(el.tagName[1]);
    if (level > last + 1) say("heading order", el, last ? `h${level} after h${last}` : `h${level} comes first`);
    last = level;
  }
  // The pixel font has 9⅓ art pixels to the em, so only whole multiples of it are sharp.
  for (const el of all.filter((node) => node.closest(".game") && [...node.childNodes].some(({ nodeType, data }) => nodeType === 3 && data.trim()))) {
    const css = getComputedStyle(el);
    const times = parseFloat(css.fontSize) / parseFloat(css.getPropertyValue("--u")) / (28 / 3);
    if (Math.abs(times - Math.round(times)) > 0.01 || ![1, 2, 3, 4, 8].includes(Math.round(times))) say("game type", el, `is ${times.toFixed(2)} times the smallest size, not 1, 2, 3, 4 or 8`);
  }

  // Words that read as if a machine had written them. The titles of papers are their authors' own.
  const wording = [
    [/—/, "an em dash"],
    [/–(?! ?(\d|now|[A-Z][a-z]{2} \d{4}))/, "an en dash outside a range of dates"],
    [/\b(additionally|crucial(ly)?|delv(e|es|ing)|enduring|enhanc(e|es|ed|ing)|foster(s|ing)?|garner(s|ed)?|interplay|intricate|pivotal|showcas(e|es|ing)|tapestry|testament|underscor(e|es|ing)|vibrant|(serves|stands) as|boasts|leverag(e|es|ing)|utili[sz](e|es|ing)|seamless(ly)?|robust)\b/i, "a worn-out word"],
    [/\bnot (just|only|merely)\b.*\bbut\b/i, "not just X but Y"],
    // A place or a date after "from" starts with a capital or a digit, and is a fact.
    [/\b[Ff]rom (the )?[a-z][^.,;:]* to\b/, "from X to Y"],
  ];
  const titles = new Set([...document.querySelectorAll("#papers h3")].map((el) => el.textContent.trim()));
  const lines = [
    ...document.body.innerText.split("\n"),
    ...all.flatMap((el) => [el.getAttribute("alt"), el.getAttribute("aria-label")]),
    document.title,
    document.querySelector("meta[name=description]")?.content,
  ];
  for (const line of new Set(lines.map((text) => text?.trim()).filter((text) => text && !titles.has(text))))
    for (const [pattern, what] of wording) if (pattern.test(line)) found.add(`wording: "${line.slice(0, 60)}" has ${what}, "${line.match(pattern)[0].slice(0, 40)}"`);
  return [...found];
}

/** "Privacy" in the footer opens a sheet that names what is recorded of a visit. `sent` is what src/components/visit.tsx sends, and the service adds the rest from the request. */
export function notice(sent) {
  const named = { id: null, source: "source", seconds: "duration", name: "nickname" };
  const added = ["place", "browser", "time", "IP address", "languages", "fingerprint"];
  const button = document.querySelector("footer button[popovertarget]");
  const sheet = button?.popoverTargetElement;
  if (button?.textContent.trim() !== "Privacy" || !button.checkVisibility({ visibilityProperty: true }) || !sheet) return ['notice: the footer has no "Privacy" that opens what is recorded'];
  button.click();
  const [open, sentence, box] = [sheet.matches(":popover-open"), sheet.innerText, sheet.getBoundingClientRect()];
  sheet.hidePopover();
  if (!open) return ['notice: "Privacy" does not open'];
  if (box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight) return ["notice: what is recorded does not fit the window"];
  return [
    ...sent.filter((field) => !(field in named)).map((field) => `notice: visits send "${field}", which this check does not know. Name it in the footer, then here`),
    ...[...sent.map((field) => named[field]), ...added]
      .filter((word) => word && !new RegExp(`\\b${word}\\b`, "i").test(sentence))
      .map((word) => `notice: the sheet under "Privacy" does not name "${word}" among what is recorded`),
  ];
}

/** The simple page: with the way through its projects and papers each opens in turn, and its words fit under or beside the picture. Leaves the page at the end. */
export async function reel(inspect, palette) {
  const pause = (ms) => new Promise((done) => setTimeout(done, ms));
  const found = new Set();
  const look = () => inspect(palette).forEach((line) => found.add(line));
  const reels = ["projects", "papers"].map((id) => document.getElementById(id));
  if (!document.querySelector("[data-simple]") || reels.includes(null)) return ["reel: the simple page has no projects or papers"];
  look();
  for (const box of [document.getElementById("experience"), ...reels]) {
    const screen = box.firstElementChild;
    const names = box.matches("section") ? [...screen.querySelectorAll(":scope > ol > li")] : [null];
    for (const [n, name] of names.entries()) {
      const top = parseFloat(getComputedStyle(box).scrollMarginTop);
      scrollTo({ top: box.getBoundingClientRect().top + scrollY - top + ((n + 0.5) / names.length) * (name ? box.offsetHeight - screen.offsetHeight : 0), behavior: "instant" });
      await pause(120);
      look();
      if (!name) continue;
      const open = names.filter((li) => li.hasAttribute("data-chosen"));
      if (open.length !== 1 || open[0] !== name) found.add(`reel: ${box.id} shows ${open.map((li) => li.querySelector("button").textContent)}, not ${name.querySelector("button").textContent}`);
      const [list, frame] = [screen.querySelector(":scope > ol"), screen.lastElementChild].map((el) => el.getBoundingClientRect());
      if (Math.max(list.bottom, frame.bottom) > innerHeight || frame.height < innerHeight / 4) found.add(`reel: ${name.querySelector("button").textContent} does not fit, its words end at ${Math.round(list.bottom)}px`);
      const picture = [...screen.lastElementChild.children].find((el) => Math.abs(el.getBoundingClientRect().top - frame.top) < 2);
      if (picture !== screen.lastElementChild.children[n]) found.add(`reel: ${box.id} shows the wrong picture at ${n + 1}`);
    }
  }
  scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
  await pause(120);
  look();
  if (document.querySelector("nav [aria-current]")?.hash !== "#contact") found.add("reel: the bar does not mark the last part");
  return [...found];
}

/** Goes past the start and the countdown, and waits for two orders. */
export async function play() {
  const press = (words) => [...document.querySelectorAll("button")].find((el) => el.textContent.trim() === words)?.click();
  press("Play without a name");
  for (let i = 0; i < 100 && document.querySelectorAll(".order").length < 2; i++) await new Promise((done) => setTimeout(done, 100));
}

/** Runs the round fast, an hour at a time in steps of a twentieth of a second, until so many are left. */
export async function forward(hours) {
  const left = () => Number(document.querySelector("[role=timer] b").textContent);
  const real = window.requestAnimationFrame;
  let steps = [];
  let time = 0;
  window.requestAnimationFrame = (step) => steps.push(step);
  // A frame already asked for comes first.
  await new Promise((done) => real(done));
  for (let hour = 0; hour < 200 && left() > hours; hour++) {
    for (let i = 0; i < 20; i++) {
      const now = steps;
      steps = [];
      time += 50;
      for (const step of now) step(time);
    }
    await new Promise((done) => setTimeout(done, 5));
  }
  window.requestAnimationFrame = real;
  for (const step of steps) real(step);
  await new Promise((done) => setTimeout(done, 300));
}

/** Gives the purse much money and the clock one digit, and expects the clock to stay where it is and nothing to touch. */
export async function clock() {
  const [purse, timer, hours] = [".purse", "[role=timer]", "[role=timer] b"].map((name) => document.querySelector(name));
  const money = purse.querySelector("b");
  const was = [money.textContent, hours.textContent];
  const game = purse.closest(".game");
  const rich = game.hasAttribute("data-rich");
  const place = () => ["left", "right"].map((side) => Math.round(timer.getBoundingClientRect()[side])).join(" to ");
  hours.textContent = "120";
  const before = place();
  hours.textContent = "5";
  const found = [];
  if (place() !== before) found.push(`clock: one digit moves it from ${before} to ${place()}`);
  hours.textContent = "120";
  // The game marks a balance of five digits, as here.
  for (const sum of ["$8,888", "$48,888"]) {
    money.textContent = sum;
    game.toggleAttribute("data-rich", sum.length > 6);
    if (innerWidth >= 1024 && place() !== before) found.push(`clock: ${sum} moves it from ${before} to ${place()}`);
    if (purse.getBoundingClientRect().right > timer.getBoundingClientRect().left) found.push(`clock: ${sum} touches it`);
    if (document.querySelector("[data-leave]").getBoundingClientRect().right > innerWidth) found.push(`clock: ${sum} pushes the way back out of the window`);
  }
  [money.textContent, hours.textContent] = was;
  game.toggleAttribute("data-rich", rich);
  return found;
}

/** Presses Pause and expects nothing beside it to move. */
export async function steady() {
  const button = document.querySelector(".game .pause");
  if (!button) return ["steady: no Pause button found"];
  const places = () => [...button.parentElement.children].map((el) => [el.getBoundingClientRect().left, el.getBoundingClientRect().width].map(Math.round).join("+")).join(" ");
  const pause = () => new Promise((done) => setTimeout(done, 80));
  const before = places();
  button.click();
  await pause();
  const found = [];
  if (!document.querySelector("dialog[open]")) found.push("steady: Pause does not open its dialog");
  if (places() !== before) found.push(`steady: controls move when Pause is pressed, ${before} then ${places()}`);
  button.click();
  await pause();
  if (document.querySelector("dialog")) found.push("steady: a second press does not go on");
  return found;
}

/** Chooses the next order and expects other words in the same three bays, at the same places. */
export async function bays() {
  const all = [...document.querySelectorAll(".slot")];
  const places = () => all.map((el) => Object.values(el.getBoundingClientRect().toJSON()).slice(0, 4).map(Math.round).join()).join(" ");
  const before = places();
  const other = document.querySelector('.order[aria-pressed="false"]');
  if (all.length !== 3) return [`bays: ${all.length} of them, not three`];
  if (!other) return ["bays: no second order to choose"];
  other.click();
  await new Promise((done) => setTimeout(done, 450));
  const found = [];
  if (other.getAttribute("aria-pressed") !== "true") found.push("bays: a press does not choose an order");
  if (places() !== before) found.push(`bays: they move with another order, ${before} then ${places()}`);
  return found;
}

/** The game's boxes are pictures cut in nine. Each stands on a plain colour, which the contrast is measured against, so that must be the picture's own. */
export async function frames() {
  const found = new Set();
  const middles = new Map();
  for (const el of document.querySelectorAll(".game *")) {
    const css = getComputedStyle(el);
    const src = css.borderImageSource.match(/url\("(.+)"\)/)?.[1];
    if (!src || !/fill/.test(css.borderImageSlice) || !el.checkVisibility({ visibilityProperty: true })) continue;
    if (!middles.has(src)) {
      const image = Object.assign(new Image(), { src });
      await image.decode();
      const brush = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height }).getContext("2d");
      brush.drawImage(image, 0, 0);
      const cut = parseFloat(css.borderImageSlice);
      const { data } = brush.getImageData(cut, cut, image.width - 2 * cut, image.height - 2 * cut);
      const count = new Map();
      for (let i = 0; i < data.length; i += 4) {
        if (!data[i + 3]) continue; // Clear: the plain colour itself is seen.
        const colour = data.slice(i, i + 3).join();
        count.set(colour, (count.get(colour) || 0) + 1);
      }
      middles.set(src, [...count].sort((a, b) => b[1] - a[1])[0]?.[0]);
    }
    const under = css.backgroundColor.match(/[\d.]+/g).slice(0, 3).join();
    if (middles.get(src) && under !== middles.get(src)) found.add(`frame: ${el.className} stands on ${under}, and ${src.split("/").pop()} is ${middles.get(src)}`);
  }
  if (!middles.size) found.add("frame: no box has a picture");
  return [...found];
}

/** Gives every control of the game the focus, as a key does, and expects a line inside its box. Frames would hide one outside, and the window's edge too. */
export function focus() {
  const found = new Set();
  const before = document.activeElement;
  for (const el of document.querySelectorAll(".game :is(button, a, input)")) {
    if (el.closest("[inert]") || !el.checkVisibility({ visibilityProperty: true })) continue;
    el.focus({ focusVisible: true, preventScroll: true });
    const css = getComputedStyle(el);
    const width = parseFloat(css.outlineWidth);
    const name = el.getAttribute("aria-label") || el.textContent || el.id;
    if (css.outlineStyle !== "solid" || width < 2 || /, 0\)$/.test(css.outlineColor)) found.add(`focus: "${name}" shows none`);
    else if (parseFloat(css.outlineOffset) > -width) found.add(`focus: the line of "${name}" is not inside its box`);
  }
  before?.focus({ preventScroll: true });
  return [...found];
}

/** Sets the first screen's edge to "full" by the keyboard, expects every field to show, checks that page as well with `inspect`, and sets it back. */
export async function dense(inspect, palette) {
  const edge = document.querySelector("#about [role=slider]");
  if (!edge) return ["density: no edge found"];
  const press = (key) => edge.dispatchEvent(new KeyboardEvent("keydown", { key }));
  const says = () => `${edge.parentElement.dataset.at}, ${edge.getAttribute("aria-valuetext")}`;
  const pause = () => new Promise((done) => setTimeout(done, 80));
  const found = [];
  press("End");
  await pause();
  if (says() !== "full, Full") found.push(`density: End does not open the full page, it is ${says()}`);
  const hidden = [...document.querySelectorAll("#about fieldset li li, #about fieldset a, #about fieldset button")].filter((el) => !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }));
  if (hidden.length) found.push(`density: ${hidden.length} words stay hidden on the full page`);
  const dead = [...document.querySelectorAll("#about fieldset a, #about fieldset button")].filter((el) => getComputedStyle(el).pointerEvents === "none");
  if (dead.length) found.push(`density: ${dead.length} links on the full page take no press`);
  found.push(...inspect(palette));
  press("ArrowLeft");
  await pause();
  if (says() !== "light, Light") found.push(`density: the page does not go back to light, it is ${says()}`);
  return found;
}

/** Presses the sun or moon and expects the page to change, to remember it, and to change back. */
export async function turns() {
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

/** Every city in the drifting row has its picture for this time of day, and the row fills its box from the first moment of its round to the last. */
export async function skylines() {
  const night = document.documentElement.hasAttribute("data-night");
  const files = new Set([...document.querySelectorAll('[style*="--day"]')].map((el) => getComputedStyle(el).backgroundImage.match(/url\("(.*)"\)/)?.[1]));
  if (!files.size) return ["skyline: no city found"];
  const found = await Promise.all(
    [...files].map(async (file) => {
      if (!file) return "skyline: a city has no picture";
      if (file.includes("-night") !== night) return `skyline: ${file.split("/").pop()} shows ${night ? "at night" : "by day"}`;
      const image = Object.assign(new Image(), { src: file });
      return image.decode().then(
        () => null,
        () => `skyline: ${file.split("/").pop()} did not load`,
      );
    }),
  );
  // The check holds the page at rest. For this the cities have to drift.
  const rest = [...document.styleSheets].find((sheet) => sheet.ownerNode.textContent.startsWith("*{animation:none"));
  if (rest) rest.disabled = true;
  let drifting = 0;
  for (const row of new Set([...document.querySelectorAll('[style*="--day"]')].filter((el) => !el.closest("[data-skyline]")).map((el) => el.parentElement))) {
    // What cuts the row off is not always its parent: that one may sway with it.
    let frame = row.parentElement;
    while (getComputedStyle(frame).overflowX === "visible") frame = frame.parentElement;
    const box = frame.getBoundingClientRect();
    if (!box.width) continue;
    const covers = () => row.firstElementChild.getBoundingClientRect().left <= box.left + 1 && row.lastElementChild.getBoundingClientRect().right >= box.right - 1;
    const moves = [row, row.parentElement].flatMap((el) => el.getAnimations());
    if (moves.length) drifting++;
    const before = moves.map((move) => move.currentTime);
    if (!covers()) found.push("skyline row: the cities leave a part of their box empty");
    // The first moment of a round, and its last. For a way back and forth these are its two ends.
    for (const rounds of [1, 2]) {
      for (const move of moves) {
        const { delay, duration } = move.effect.getTiming();
        move.currentTime = delay + duration * rounds - (rounds - 1) * 50;
      }
      if (moves.length && !covers()) found.push(`skyline row: the cities leave a part of their box empty at the ${rounds === 1 ? "start" : "end"} of their round`);
    }
    moves.forEach((move, i) => (move.currentTime = before[i]));
  }
  if (rest) rest.disabled = false;
  if (!drifting) found.push("skyline row: no row of cities moves");
  return found.filter(Boolean);
}

/**
 * What the first screen shows: one city and nothing left from the one before, its name on the board and its station marked. The city fills the
 * sky at every place of the edge, and nothing lies on a word or a control. Returns what is wrong.
 */
export function scene() {
  const found = [];
  const about = document.querySelector("#about");
  const box = about.querySelector("[data-skyline]");
  const rows = box.querySelectorAll("[data-row]");
  if (rows.length !== 1 || box.childElementCount !== 1) found.push(`scene: ${rows.length} rows of cities and ${box.childElementCount - rows.length} other parts stand there, not one row alone`);
  const [row] = rows;
  if (!row) return found;
  const layers = row.querySelectorAll("[data-here] > i").length - 1 + about.querySelectorAll("[data-rail] > i, [data-skyline] ~ i").length - 1;
  if (layers || about.hasAttribute("data-evening") || about.querySelector("[data-show]")) found.push(`scene: ${layers} layers of an evening are left`);
  if (row.childElementCount !== 6 || !row.querySelector("[data-here]")) found.push("scene: the row is not complete");
  const marked = [...about.querySelectorAll("[data-stations] input")].filter((el) => el.checked);
  const plain = (text) => text.toLowerCase().replace(/[^a-z]/g, "");
  const name = plain(about.querySelector("[data-stations] p").textContent);
  const wanted = plain(marked[0]?.getAttribute("aria-label") ?? "");
  if (marked.length !== 1 || name !== wanted || row.dataset.row !== wanted) found.push(`scene: the city is ${row.dataset.row}, the board says ${name} and the station is ${wanted}`);

  const sky = box.parentElement.parentElement.getBoundingClientRect();
  const cells = [...row.children].map((cell) => cell.getBoundingClientRect());
  if (cells[0]?.left > sky.left + 1 || cells.at(-1).right < sky.right - 1) found.push("scene: the city leaves a part of the sky empty");
  cells.slice(1).forEach(({ left }, i) => left > cells[i].right && found.push("scene: a gap shows between two cities"));

  const { left, right } = about.querySelector("[data-stations]").getBoundingClientRect();
  if (left < 0 || right > innerWidth + 0.5) found.push("scene: the stations run past the window");
  for (const el of about.querySelectorAll("[data-stations] input")) {
    const { width, height } = el.getBoundingClientRect();
    const need = innerWidth < 1024 ? 44 : 24;
    if (width < 24 || height < need) found.push(`scene: a station takes a press on ${Math.round(width)}x${Math.round(height)}px, at least 24x${need}`);
  }
  for (const el of about.querySelectorAll("h1, p, a, button, input, [role=slider]")) {
    if (el.closest("[aria-hidden=true]") || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    // Words are laid out for the widest paper, so it is their first line that counts, not their box.
    const range = document.createRange();
    const text = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode();
    if (text) range.selectNodeContents(text);
    const { left: x, top: y, width, height } = text ? range.getClientRects()[0] : el.getBoundingClientRect();
    const at = [x + width / 2, y + height / 2];
    // Under the bar or off the window.
    if (at[1] < 60 || at[1] > innerHeight || at[0] > innerWidth) continue;
    const top = document.elementFromPoint(...at);
    if (top && !el.contains(top) && !top.contains(el)) found.push(`scene: <${el.tagName.toLowerCase()}> "${(el.getAttribute("aria-label") || el.textContent).trim().slice(0, 24)}" lies under something`);
  }
  // The board keeps clear of the words and the knob, with the longest name too.
  const board = [...about.querySelectorAll("[data-stations] p > span")].map((el) => el.getBoundingClientRect());
  for (const el of [about.querySelector("[role=slider] svg"), ...about.querySelectorAll("h1, a, fieldset button")]) {
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const word = el.getBoundingClientRect();
    if (board.some((tile) => tile.right > word.left + 1 && tile.left < word.right - 1 && tile.bottom > word.top + 1 && tile.top < word.bottom - 1)) found.push(`scene: the board lies on "${(el.getAttribute("aria-label") || el.textContent).trim().slice(0, 24) || "the knob"}"`);
  }
  return [...new Set(found)];
}

/** Goes to every city by its station, at rest, and with the edge at both places. `scene` checks each. */
export async function tour(scene) {
  const pause = (ms) => new Promise((done) => setTimeout(done, ms));
  scrollTo({ top: 0, behavior: "instant" });
  // The game lies over the page here, and the page under it takes no press. It keeps its size: its round goes on, and a sign that lands is measured.
  const game = document.querySelector("#game");
  const page = document.querySelector("[inert]");
  game.style.visibility = "hidden";
  page.inert = false;
  await pause(60);
  const edge = document.querySelector("#about [role=slider]");
  const press = (key) => edge.dispatchEvent(new KeyboardEvent("keydown", { key }));
  const found = scene();
  const stations = [...document.querySelectorAll("[data-stations] input")];
  for (const station of [...stations.slice(1), stations[0]]) {
    station.click();
    const file = station.getAttribute("aria-label").toLowerCase().replace(" ", "");
    for (let i = 0; i < 60 && document.querySelector("[data-skyline] [data-row]")?.dataset.row !== file; i++) await pause(25);
    found.push(...scene());
    if (station === stations[4]) {
      press("End");
      await pause(80);
      found.push(...scene());
      press("ArrowLeft");
      await pause(80);
    }
  }
  game.style.visibility = "";
  page.inert = true;
  return [...new Set(found)];
}

/** Sends the train off, waits for the next one, and lets evening fall and morning come. Each has to be seen, and has to leave nothing behind. Needs motion. */
export async function lives(scene) {
  const pause = (ms) => new Promise((done) => setTimeout(done, ms));
  const about = document.querySelector("#about");
  document.querySelector('nav a[href="#about"]').click();
  await pause(1500);
  scrollTo({ top: 0, behavior: "instant" });
  const row = () => about.querySelector("[data-skyline] [data-row]").dataset.row;
  /** Watches until the first screen has shown something and rests again. */
  const watch = async (what, seen) => {
    let was = false;
    for (let i = 0; i < 200; i++) {
      await pause(50);
      const now = Boolean(seen());
      was ||= now;
      if (was && !now) break;
    }
    await pause(900);
    return was ? scene().map((line) => `${line}, after ${what}`) : [`scene: ${what} does not show`];
  };
  const tiles = () => about.querySelector("[data-skyline]").childElementCount > 2;
  const other = (what) => {
    for (const move of document.getAnimations()) {
      if (!move.effect.target?.closest?.("#about [aria-hidden=true]") || move instanceof CSSAnimation || move instanceof CSSTransition) continue;
      for (const frame of move.effect.getKeyframes()) {
        const extra = Object.keys(frame).filter((key) => !["offset", "computedOffset", "easing", "composite", "transform", "opacity"].includes(key));
        if (extra.length) found.push(`scene: ${what} moves ${extra}, not only transform and opacity`);
      }
    }
  };
  const found = [];
  const before = row();
  const plane = about.querySelector("[data-skyline] ~ img");
  const { src } = plane;
  const train = about.querySelector("[data-rail] img");
  const press = { bubbles: true, button: 0, pointerId: 1, clientX: 9, clientY: 9 };
  train.dispatchEvent(new PointerEvent("pointerdown", press));
  dispatchEvent(new PointerEvent("pointerup", press));
  found.push(...(await watch("a train", () => (other("a train"), tiles()))));
  if (row() === before) found.push("scene: the next train brings no city");
  for (let i = 0; i < 60 && (plane.src === src || !plane.checkVisibility({ visibilityProperty: true })); i++) await pause(50);
  await pause(2500);
  const { left, right } = plane.getBoundingClientRect();
  if (plane.src === src || !plane.checkVisibility({ visibilityProperty: true }) || right < 0 || left > innerWidth) found.push("scene: no plane follows the train");
  about.querySelectorAll("[data-stations] input")[7].click();
  found.push(...(await watch("a press on a station", tiles)));
  for (const what of ["evening", "morning"]) {
    about.querySelector('[aria-label="Night mode"]').click();
    found.push(...(await watch(what, () => (other(what), about.hasAttribute("data-evening")))));
  }
  localStorage.removeItem("night");
  if (about.querySelector("[data-skyline] [data-row]").getAnimations().length !== 1) found.push("scene: the city does not drift");
  return [...new Set(found)];
}

/** Sends a train back along the timeline and expects the solid colour to end at its front. Needs motion. */
export async function follows() {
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
export async function returns() {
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
export async function whole(names) {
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

/** Animations that run where nobody sees them. */
export function unseen() {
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
