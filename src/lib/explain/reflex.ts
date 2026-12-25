import { clamp, dot, ease, line, words, type Pen, type Scene, type Spot } from "./pen";

/** The four parts of the lamp's ring with their real frequencies, and where on the table each one shines. x runs to the right, y to the visitor. */
const PARTS = [
  { x: -0.62, y: 0, khz: 40, color: "--blue", from: 0.75 },
  { x: 0, y: -0.62, khz: 50, color: "--green", from: 1.25 },
  { x: 0.62, y: 0, khz: 60, color: "--part-3", from: 1.75 },
  { x: 0, y: 0.62, khz: 70, color: "--part-4", from: 0.25 },
];

/** Every table sends the light back in its own way. As in figure 4 of the paper, a part can even get darker where it got brighter before. */
const TABLES = [
  { fill: "#1b2536", gain: [1, 1, 1, 1] },
  { fill: "#f4f6f9", gain: [0.9, -0.75, 1.1, 0.8] },
  { fill: "#b98a5e", gain: [-0.6, 0.8, 0.7, 1.1] },
];

const SAMPLES = 100;
/** Farther from the middle of the table the hand is not drawn. */
export const REACH = 1.55;
const near = (hand: Spot, part: Spot) => Math.exp(-((hand.x - part.x) ** 2 + (hand.y - part.y) ** 2) / 0.3);

/** Which way the hand went, told only by when each part of the light changed. */
function read(trail: Spot[]) {
  const when = PARTS.map((part) => {
    let [sum, at] = [0, 0];
    trail.forEach((hand, i) => {
      const s = near(hand, part);
      sum += s;
      at += s * i;
    });
    return { sum, at: at / (sum || 1) };
  });
  const [left, back, right, front] = when;
  const across = Math.min(left.sum, right.sum) > 1.5 ? right.at - left.at : 0;
  const along = Math.min(back.sum, front.sum) > 1.5 ? front.at - back.at : 0;
  if (Math.max(Math.abs(across), Math.abs(along)) < 3) return "";
  if (Math.abs(across) > Math.abs(along)) return across > 0 ? "Left-Right" : "Right-Left";
  return along > 0 ? "Back-Front" : "Front-Back";
}

/** A hand seen from above and behind, its fingers away from the visitor. */
function drawHand(pen: Pen, x: number, y: number, size: number) {
  const { g, color } = pen;
  const shape = (width: number, tone: string) => {
    const part = (points: number[][], thick: number) => line(pen, points.map(([a, b]) => ({ x: x + a * size, y: y + b * size })), tone, thick * size + width);
    part([[0.1, 0.35], [0.5, 1.5]], 0.34);
    part([[-0.13, 0.1], [0.13, 0.1], [0.13, 0.32], [-0.1, 0.32]], 0.3);
    part([[-0.21, 0], [-0.3, -0.42]], 0.13);
    part([[-0.07, -0.04], [-0.1, -0.56]], 0.13);
    part([[0.08, -0.04], [0.1, -0.52]], 0.13);
    part([[0.22, 0], [0.29, -0.38]], 0.13);
    part([[-0.2, 0.28], [-0.45, 0.02]], 0.14);
  };
  g.save();
  shape(5, color("--ink"));
  shape(0, "#f2c9a5");
  g.restore();
}

/** The place of the hand over the table for a point of the drawing, so that the pointer can be the hand. */
export function handAt(w: number, h: number, x: number, y: number): Spot {
  const { cx, rx, ry, table, lift } = sizes(w, h);
  return { x: clamp((x - cx) / (rx * 1.15), -1.6, 1.6), y: clamp((y - (table - lift)) / (ry * 1.9), -1.6, 1.6) };
}

function sizes(w: number, h: number) {
  const wide = w > h * 1.5;
  const area = wide ? { w: w * 0.5, h } : { w, h: h * 0.56 };
  const rx = Math.min(area.w * 0.36, area.h * 0.46);
  const side = wide ? { x: area.w + 8, y: h * 0.1, w: w - area.w - 32, h: h * 0.8 } : { x: 16, y: area.h + 4, w: w - 32, h: h - area.h - 8 };
  return { wide, cx: area.w / 2, rx, ry: rx * 0.3, lamp: area.h * 0.2, table: area.h * 0.75, lift: area.h * 0.22, side };
}

export const reflex: Scene = (pen, step, p, visitor) => {
  const { g, w, h, color } = pen;
  const { wide, cx, rx, ry, lamp, table, lift, side } = sizes(w, h);
  const at = ({ x, y }: Spot, up = 0) => ({ x: cx + x * rx * 1.15, y: table + y * ry * 1.35 - up });

  // On the last step the hand goes three times, over three tables.
  const round = step === 2 ? Math.min(TABLES.length - 1, Math.floor(p * TABLES.length)) : 0;
  const q = step === 2 ? Math.min(1, p * TABLES.length - round) : p;
  const auto = (t: number): Spot => ({ x: -1.6 + 3.2 * ease(t, 0.1, 0.8), y: 0 });
  const trail = visitor ?? (step ? Array.from({ length: Math.round(q * SAMPLES) + 1 }, (_, i) => auto(i / SAMPLES)) : []);
  const hand = trail[trail.length - 1];
  const surface = TABLES[round];

  // The table.
  g.save();
  g.fillStyle = surface.fill;
  g.strokeStyle = color("--ink");
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(cx, table, rx * 1.35, ry * 1.75, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.restore();

  // Four beams, each with light that comes in its own rhythm.
  PARTS.forEach((part, i) => {
    const tone = color(part.color);
    const on = step || visitor ? 1 : ease(p, i * 0.13, i * 0.13 + 0.12);
    const top = { x: cx + part.x * rx * 1.5, y: lamp + part.y * ry * 1.5 };
    const foot = at(part);
    g.save();
    g.globalAlpha = 0.28 * on;
    g.fillStyle = tone;
    g.beginPath();
    g.moveTo(top.x - 6, top.y);
    g.lineTo(foot.x - rx * 0.26, foot.y);
    g.ellipse(foot.x, foot.y, rx * 0.26, ry * 0.36, 0, Math.PI, 0, true);
    g.lineTo(top.x + 6, top.y);
    g.fill();
    g.restore();
    const beats = part.khz / 10;
    for (let k = 0; k < beats; k++) {
      const t = (k / beats + p * (step ? 3 : 1.5)) % 1;
      dot(pen, top.x + (foot.x - top.x) * t, top.y + (foot.y - top.y) * t, 2.5, tone, on);
    }
  });

  // The ring, its four parts, and the one sensor in its middle.
  const ring = (from: number, to: number, tone: string, width: number) => {
    g.save();
    g.strokeStyle = tone;
    g.lineWidth = width;
    g.beginPath();
    g.ellipse(cx, lamp, rx * 0.93, ry * 0.93, 0, from * Math.PI, to * Math.PI);
    g.stroke();
    g.restore();
  };
  ring(0, 2, color("--ink"), 15);
  PARTS.forEach((part) => ring(part.from + 0.03, part.from + 0.47, color(part.color), 9));
  const eye = { x: cx, y: lamp };
  if (hand) {
    const palm = at(hand, lift);
    PARTS.forEach((part) => {
      const s = near(hand, part);
      if (s > 0.15) line(pen, [palm, eye], color(part.color), 1 + 4 * s, s);
    });
  }
  dot(pen, eye.x, eye.y, 8, color("--ink"));
  dot(pen, eye.x, eye.y, 4, color("--figure"));
  if (hand && Math.abs(hand.x) < REACH && Math.abs(hand.y) < REACH) {
    const palm = at(hand, lift);
    drawHand(pen, palm.x, palm.y, rx * 0.5);
  }

  // What the sensor gets: one row for each part.
  const type = wide ? 16 : 14;
  const label = type * 4;
  const answerRoom = step || visitor ? type * 2.4 : 0;
  const row = (side.h - type * 2.4) / PARTS.length;
  PARTS.forEach((part, i) => {
    const tone = color(part.color);
    const y = side.y + row * (i + 0.5);
    const on = step || visitor ? 1 : ease(p, i * 0.13, i * 0.13 + 0.12);
    words(pen, `${part.khz} kHz`, side.x, y, type, tone, { bold: true, alpha: on });
    const [left, width] = [side.x + label, side.w - label];
    const points: Spot[] = [];
    if (step || visitor) {
      const over = visitor ? SAMPLES - trail.length : 0;
      trail.forEach((spot, k) => points.push({ x: left + ((k + over) / SAMPLES) * width, y: y - near(spot, part) * surface.gain[i] * row * 0.42 }));
      line(pen, [{ x: left, y }, { x: left + width, y }], tone, 1, 0.35);
    } else {
      for (let x = 0; x <= width; x += 1.5) points.push({ x: left + x, y: y + Math.sin(((x / width) * part.khz * 0.45 - p * 5) * Math.PI) * row * 0.26 });
    }
    line(pen, points, tone, 2.5, on);
  });
  if (answerRoom) {
    const known = visitor || q > 0.7 ? read(trail) : "";
    words(pen, known, side.x + label, side.y + side.h - type * 0.9, type * 1.5, color("--ink"), { bold: true });
  }
};
