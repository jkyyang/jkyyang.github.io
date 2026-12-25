import { chance, clamp, dot, ease, line, mix, words, type Pen, type Scene, type Spot } from "./pen";

const TOOLS = ["Google Docs", "Slack", "Zoom", "Audacity"];
const TONES = ["--blue", "--green", "--part-3", "--part-4"];

/** Head and shoulders. y is the foot. */
function person(pen: Pen, x: number, y: number, size: number, tone: string) {
  const { g } = pen;
  dot(pen, x, y - size * 0.98, size * 0.3, tone);
  g.save();
  g.fillStyle = tone;
  g.beginPath();
  g.arc(x, y, size * 0.55, Math.PI, 0);
  g.fill();
  g.restore();
}

/** Bars of sound between two ends. `loud` runs from 0 to 1. */
function sound(pen: Pen, x: number, y: number, w: number, h: number, tone: string, seed: number, loud = 1, alpha = 1) {
  const step = 6;
  const count = Math.max(1, Math.floor(w / step));
  for (let i = 0; i < count; i++) {
    const high = Math.max(2, h * (0.25 + 0.75 * chance(seed + i)) * loud);
    const at = x + (i + 0.5) * (w / count);
    line(pen, [{ x: at, y: y - high / 2 }, { x: at, y: y + high / 2 }], tone, 3, alpha);
  }
}

/** Pieces of a story in four tools come together on one line. */
function story(pen: Pen, p: number) {
  const { w, h, color } = pen;
  const type = clamp(w / 42, 14, 18);
  const joined = ease(p, 0.45, 0.8);
  const size = Math.min(h * 0.2, w * 0.1);
  const people: Spot[] = [0.2, 0.5, 0.8].map((x) => ({ x: w * x, y: h * 0.29 }));
  const pieces = 8;
  const [left, wide] = [w * 0.06, w * 0.88];
  const long = wide / pieces;
  const track = h * 0.62;
  for (let i = 0; i < pieces; i++) {
    const tool = (i * 3) % TOOLS.length;
    const column = i % 4;
    const loose = { x: w * (0.06 + 0.235 * column) + Math.sin(p * 9 + i) * 4, y: h * (i < 4 ? 0.5 : 0.8) + Math.cos(p * 8 + i * 2) * 5 + (column % 2) * h * 0.05 };
    const x = mix(loose.x, left + long * i, joined);
    const y = mix(loose.y, track, joined);
    const width = mix(Math.min(w * 0.17, long * 1.5), long, joined);
    const tone = color(TONES[tool]);
    // Everyone has to look everywhere.
    people.forEach((one, k) => (k + i) % 2 === 0 && line(pen, [{ x: one.x, y: one.y + 6 }, { x: x + width / 2, y: y - h * 0.07 }], color("--quiet"), 1, 0.5 * (1 - joined)));
    sound(pen, x, y, width, h * mix(0.1, 0.26, joined), tone, i * 40);
    if (i < 4) words(pen, TOOLS[tool], x + width / 2, y + h * 0.09, type * (w < 420 ? 0.93 : 1), tone, { align: "center", bold: true, alpha: 1 - ease(p, 0.45, 0.6) });
  }
  people.forEach((one) => {
    line(pen, [{ x: one.x, y: one.y + 4 }, { x: one.x, y: track - h * 0.16 }], color("--ink"), 2, ease(p, 0.75, 0.9));
    person(pen, one.x, one.y, size, color("--ink"));
  });
  words(pen, "Story Architect", w / 2, h * 0.89, type * 1.25, color("--ink"), { align: "center", bold: true, alpha: ease(p, 0.7, 0.85) });
}

/** Under a heavy plan the talk is thin. With help at the right moment the plan gets short and the talk loud. */
function recording(pen: Pen, p: number) {
  const { g, w, h, color } = pen;
  const type = clamp(w / 42, 14, 18);
  const plan = ease(p, 0.02, 0.35) - 0.8 * ease(p, 0.5, 0.7);
  const talk = 0.12 + 0.88 * ease(p, 0.55, 0.8);
  const size = Math.min(h * 0.34, w * 0.15);
  const floor = h * 0.86;
  const [host, guest] = [w * 0.14, w * 0.86];
  person(pen, host, floor, size, color("--blue"));
  person(pen, guest, floor, size, color("--green"));
  const lines = 10;
  const shown = Math.max(0, plan) * lines;
  const gap = h * 0.042;
  for (let i = 0; i < lines; i++) {
    const wide = w * (0.2 + 0.12 * chance(i + 3));
    line(pen, [{ x: w * 0.34, y: h * 0.07 + i * gap }, { x: w * 0.34 + wide, y: h * 0.07 + i * gap }], color("--quiet"), Math.min(5, gap * 0.45), clamp(shown - i));
  }
  const moving = Math.floor(p * 40);
  const middle = floor - size * 0.6;
  const span = guest - host - size * 1.6;
  sound(pen, host + size * 0.8, middle, span / 2 - 4, h * 0.36, color("--blue"), moving, talk);
  sound(pen, w / 2 + 4, middle, span / 2 - 4, h * 0.36, color("--green"), moving + 200, talk);
  const help = ease(p, 0.5, 0.65);
  words(pen, "Live Collaborator", w / 2, h * 0.3, type * 1.25, color("--ink"), { align: "center", bold: true, alpha: help });
  // It passes a short note to each of them.
  g.save();
  for (const [x, side] of [[host, 1], [guest, -1]]) {
    const y = floor - size * 1.65;
    line(pen, [{ x: w / 2 - side * type * 5.2, y: h * 0.3 }, { x, y: h * 0.3 }, { x, y }], color("--ink"), 2, help);
    dot(pen, x, y, 4, color("--ink"), help);
  }
  g.restore();
}

/** The more listeners, the thinner the line to each. Then one voice speaks for all of them. */
function listeners(pen: Pen, p: number) {
  const { w, h, color } = pen;
  const type = clamp(w / 42, 14, 18);
  const most = 150;
  const count = Math.round(mix(5, most, ease(p, 0.12, 0.45)));
  const proxy = ease(p, 0.55, 0.8);
  const size = Math.min(h * 0.34, w * 0.15);
  const host = { x: w * 0.12, y: h * 0.62 };
  const hub = { x: w * 0.46, y: h * 0.5 };
  const mouth = { x: host.x + size * 0.45, y: h * 0.5 };
  for (let i = 0; i < count; i++) {
    const near = i < 5 ? 0.3 : 0;
    const x = w * (0.66 + 0.31 * chance(i * 2 + 1)) - near * w * 0.1 * proxy;
    const y = h * (0.07 + 0.86 * chance(i * 2 + 2));
    const thin = clamp(4 - count / 14, 0.5, 4);
    line(pen, [mouth, { x, y }], color("--blue"), thin, (count < 20 ? 0.9 : 0.3) * (1 - proxy));
    line(pen, [hub, { x, y }], color("--green"), 1, 0.4 * proxy);
    dot(pen, x, y, clamp(w / 130, 3, 5), color("--green"));
  }
  line(pen, [mouth, hub], color("--green"), 8, proxy);
  dot(pen, hub.x, hub.y, 13 * proxy, color("--ink"));
  person(pen, host.x, host.y, size, color("--blue"));
  words(pen, "Feedback Proxy", hub.x + 8, host.y + type * 1.3, type * 1.25, color("--ink"), { align: "right", bold: true, alpha: proxy });
}

export const podcast: Scene = (pen, step, p) => [story, recording, listeners][step](pen, p);
