import { clamp, dot, ease, line, words, type Pen, type Scene, type Spot } from "./pen";

/** Two people and a table in a shot of 512 by 288. The points of a person: head, neck, shoulders, elbows, wrists, hips, knees and ankles. */
type Body = number[][];
interface Shot {
  people: { name: string; color: string; body: Body }[];
  thing: { name: string; box: [number, number, number, number] };
}

const BONES = [[0, 1], [1, 2], [1, 3], [2, 4], [4, 6], [3, 5], [5, 7], [2, 8], [3, 9], [8, 9], [8, 10], [10, 12], [9, 11], [11, 13]];
/** The camera shows a part of the scene: `zoom` times as large, with this point of it in the middle. */
const seen = (body: Body, zoom: number, x: number, y: number): Body => body.map(([a, b]) => [Math.round((a - x) * zoom + 256), Math.round((b - y) * zoom + 144)]);

const SHE: Body = [[118, 74], [120, 102], [102, 108], [139, 107], [92, 143], [168, 122], [104, 172], [202, 116], [107, 174], [133, 174], [104, 218], [138, 217], [100, 262], [142, 262]];
const HE: Body = [[372, 82], [368, 110], [348, 115], [388, 116], [326, 140], [404, 150], [294, 142], [388, 180], [353, 180], [381, 181], [348, 222], [386, 222], [346, 264], [392, 264]];
const SHE_NEAR: Body = [[128, 78], [126, 106], [108, 112], [146, 111], [112, 146], [182, 128], [148, 160], [226, 138], [113, 178], [139, 178], [109, 222], [144, 221], [106, 264], [146, 264]];
const HE_NEAR: Body = [[338, 82], [338, 110], [318, 115], [358, 116], [292, 134], [372, 150], [252, 138], [346, 172], [323, 180], [351, 181], [318, 222], [356, 222], [316, 264], [360, 264]];

const SHOTS: [Shot, Shot] = [
  { people: [{ name: "she", color: "--film-1", body: SHE }, { name: "he", color: "--film-2", body: HE }], thing: { name: "table", box: [196, 190, 312, 266] } },
  { people: [{ name: "she", color: "--film-1", body: seen(SHE_NEAR, 1.6, 236, 142) }, { name: "he", color: "--film-2", body: seen(HE_NEAR, 1.6, 236, 142) }], thing: { name: "table", box: [186, 221, 390, 288] } },
];
const [WIDTH, HEIGHT] = [512, 288];
const inside = ([x, y]: number[]) => x >= 0 && x <= WIDTH && y >= 0 && y <= HEIGHT;

interface Token {
  text: string;
  color: string;
  /** The person or thing it belongs to, and its point. A name has none. */
  who: number;
  point: number;
}

/** A shot as the words that GPT reads: a name, then two numbers for each point. Points outside the picture are 0 0, as in the paper. */
const write = ({ people, thing }: Shot): Token[] => [
  ...people.flatMap(({ name, color, body }, who) => [{ text: name, color, who, point: -1 }, ...body.flatMap((point, i) => (inside(point) ? point : [0, 0]).map((n) => ({ text: String(n), color, who, point: i })))]),
  { text: thing.name, color: "--film-3", who: 2, point: -1 },
  ...thing.box.map((n, i) => ({ text: String(n), color: "--film-3", who: 2, point: i })),
];
const TOKENS = SHOTS.map(write);

/** A shot in its frame. `paint` is how much of the filmed picture shows, `known` how many of its tokens are there. */
function drawShot(pen: Pen, shot: Shot, tokens: Token[], at: { x: number; y: number; w: number }, paint: number, known: number) {
  const { g, color } = pen;
  const k = at.w / WIDTH;
  const place = ([x, y]: number[]): Spot => ({ x: at.x + x * k, y: at.y + y * k });
  const high = HEIGHT * k;
  g.save();
  g.beginPath();
  g.rect(at.x, at.y, at.w, high);
  g.clip();
  g.fillStyle = "#1a2a48";
  g.fillRect(at.x, at.y, at.w, high);
  if (paint > 0) {
    g.save();
    g.globalAlpha = paint;
    const block = (x: number, y: number, w: number, h: number, fill: string) => {
      g.fillStyle = fill;
      g.fillRect(at.x + x * k, at.y + y * k, w * k + 1, h * k + 1);
    };
    block(0, 0, 512, 288, "#f0c27b");
    block(0, 214, 512, 74, "#8a5a3c");
    block(196, 30, 116, 92, "#fff3d6");
    block(203, 37, 48, 78, "#7fc4ee");
    block(257, 37, 48, 78, "#7fc4ee");
    block(430, 60, 56, 154, "#6d4630");
    const [x1, y1, x2, y2] = shot.thing.box;
    block(x1, y1, x2 - x1, 12, "#5b3524");
    block(x1 + 10, y1 + 12, 9, y2 - y1 - 12, "#5b3524");
    block(x2 - 19, y1 + 12, 9, y2 - y1 - 12, "#5b3524");
    shot.people.forEach(({ body }, i) => {
      const b = body.map(place);
      const cloth = ["#c8324a", "#2f6a8f"][i];
      for (const [a, c] of [[8, 10], [10, 12], [9, 11], [11, 13]]) line(pen, [b[a], b[c]], "#26324a", 17 * k);
      line(pen, [b[2], b[3], b[9], b[8], b[2]], cloth, 18 * k);
      line(pen, [b[1], b[8]], cloth, 26 * k);
      for (const [a, c] of [[2, 4], [4, 6], [3, 5], [5, 7]]) line(pen, [b[a], b[c]], cloth, 13 * k);
      for (const c of [6, 7]) dot(pen, b[c].x, b[c].y, 7 * k, "#f2c9a5");
      dot(pen, b[0].x, b[0].y - 4 * k, 21 * k, ["#4a2c1d", "#241a17"][i]);
      dot(pen, b[0].x + (i ? -4 : 4) * k, b[0].y + 2 * k, 16 * k, "#f2c9a5");
    });
    g.restore();
  }
  // Only the places: a point stands once both its numbers are there, a bone once both its ends stand.
  if (known > 0) {
    g.save();
    g.globalAlpha = 1 - paint * 0.4;
    const count = (who: number) => tokens.slice(0, known).filter((token) => token.who === who && token.point >= 0).length;
    shot.people.forEach(({ body, color: name }, who) => {
      const ready = Math.floor(count(who) / 2);
      const tone = color(name);
      for (const [a, b] of BONES) if (a < ready && b < ready) line(pen, [place(body[a]), place(body[b])], tone, Math.max(1.5, 4 * k), 0.75);
      body.slice(0, ready).forEach((point) => dot(pen, place(point).x, place(point).y, Math.max(2.5, 6 * k), tone));
    });
    if (count(2) === 4) {
      const [x1, y1, x2, y2] = shot.thing.box;
      g.strokeStyle = color("--film-3");
      g.lineWidth = 2;
      g.strokeRect(at.x + x1 * k + 1, at.y + y1 * k + 1, (x2 - x1) * k - 2, (y2 - y1) * k - 2);
    }
    g.restore();
  }
  g.restore();
}

/** A piece of film around one or two frames. */
function film(pen: Pen, x: number, y: number, w: number, high: number, hole: number) {
  const { g, color } = pen;
  g.fillStyle = "#0a1222";
  g.fillRect(x, y, w, high + hole * 6);
  g.fillStyle = color("--film-hole");
  const count = Math.floor(w / (hole * 2.6));
  const step = w / count;
  for (let i = 0; i < count; i++) for (const row of [y + hole, y + high + hole * 4]) g.fillRect(x + step * (i + 0.5) - hole * 0.65, row, hole * 1.3, hole);
}

export const video: Scene = (pen, step, p) => {
  const { g, w, h, color } = pen;
  const hole = clamp(h * 0.025, 4, 9);
  const side = 16;
  // With room beside them the shot, its text and the next shot stand in the order they are read. Else the text runs under both shots.
  const flat = w > h * 2.2;
  const wide = flat ? Math.min(w * 0.36, ((h * 0.92 - hole * 6) * WIDTH) / HEIGHT) : (w - 6) / 2;
  const high = (wide * HEIGHT) / WIDTH;
  const top = flat ? (h - high - hole * 6) / 2 : h * 0.03;
  const [one, two] = flat ? [side, w - side - wide] : [0, wide + 6];
  if (flat) for (const x of [one, two]) film(pen, x, top, wide, high, hole);
  else film(pen, 0, top, w, high, hole);

  const [first, second] = TOKENS;
  const said = step === 1 ? Math.round(first.length * ease(p, 0.02, 0.85)) : first.length;
  const next = step === 2 ? Math.round(second.length * clamp((p - 0.05) / 0.85)) : 0;
  drawShot(pen, SHOTS[0], first, { x: one, y: top + hole * 3, w: wide }, step ? 0 : 1 - ease(p, 0.35, 0.8), step || p > 0.2 ? first.length : 0);
  drawShot(pen, SHOTS[1], second, { x: two, y: top + hole * 3, w: wide }, 0, next);
  if (!step) return;

  // The numbers as they are written. When they need more lines than there are, the oldest leave.
  const size = clamp(w / 55, 13, 17);
  const face = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
  g.font = `500 ${size}px ${face}`;
  const cell = g.measureText("000 ").width;
  const page = flat ? { x: one + wide + side, y: top, w: two - one - wide - side * 2, h: high + hole * 6 } : { x: side, y: top + high + hole * 6 + 8, w: w - side * 2, h: h - top - high - hole * 6 - 8 };
  const lead = size * 1.35;
  const rows = Math.max(1, Math.floor(page.h / lead));
  const perRow = Math.max(3, Math.floor((page.w + cell / 4) / cell));
  const tokens = [...first.slice(0, said), ...second.slice(0, next)];
  const cells: { token: Token; at: number }[] = [];
  let at = 0;
  tokens.forEach((token, i) => {
    // A name begins a line, so each person and thing can be found.
    if (token.point < 0) at += (perRow - (at % perRow)) % perRow;
    cells.push({ token, at });
    at += Math.ceil((token.text.length + 1) / 4);
    if (i === tokens.length - 1) return;
    const need = Math.ceil((tokens[i + 1].text.length + 1) / 4);
    if ((at % perRow) + need > perRow) at += (perRow - (at % perRow)) % perRow;
  });
  if (!cells.length) return;
  const end = cells[cells.length - 1];
  const skip = Math.max(0, Math.floor(end.at / perRow) - rows + 1);
  const spot = (n: number): Spot => ({ x: page.x + (page.w + cell / 4 - perRow * cell) / 2 + (n % perRow) * cell, y: page.y + (Math.floor(n / perRow) - skip + 0.5) * lead });
  cells.forEach(({ token, at: n }, i) => {
    if (Math.floor(n / perRow) < skip) return;
    const { x, y } = spot(n);
    words(pen, token.text, x, y, size, color(token.color.replace("film", "word")), { face, bold: token.point < 0, alpha: step === 2 && i < first.length ? 0.8 : 1 });
  });
  if (p < 0.9) {
    const { x, y } = spot(end.at);
    g.fillStyle = color("--ink");
    g.fillRect(x + (cell / 4) * (end.token.text.length + 0.3), y - size * 0.55, size * 0.5, size * 1.1);
  }
};
