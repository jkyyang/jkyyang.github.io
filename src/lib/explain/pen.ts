/** What a drawing is made with. Lengths are CSS pixels, so words and lines are as thick on a phone as on a computer. */
export interface Pen {
  g: CanvasRenderingContext2D;
  w: number;
  h: number;
  /** The colours of the page, by the names in globals.css. */
  color: (name: string) => string;
  font: string;
}

export interface Spot {
  x: number;
  y: number;
}

/** One step of an explanation, drawn at `p`, 0 to 1. `trail` is where the visitor's pointer went lately, if it is there. */
export type Scene = (pen: Pen, step: number, p: number, trail: Spot[] | null) => void;

export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;

/** 0 before `from`, 1 after `to`, smooth in between. */
export function ease(p: number, from = 0, to = 1) {
  const t = clamp((p - from) / (to - from));
  return t * t * (3 - 2 * t);
}

/** A number between 0 and 1 that is always the same for the same n. */
export const chance = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

export function line({ g }: Pen, points: Spot[], color: string, width: number, alpha = 1) {
  if (points.length < 2) return;
  g.save();
  g.globalAlpha *= alpha;
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = g.lineJoin = "round";
  g.beginPath();
  points.forEach(({ x, y }, i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
  g.restore();
}

export function dot({ g }: Pen, x: number, y: number, r: number, color: string, alpha = 1) {
  g.save();
  g.globalAlpha *= alpha;
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  g.fill();
  g.restore();
}

export function words({ g, font }: Pen, text: string, x: number, y: number, size: number, color: string, { align = "left" as CanvasTextAlign, alpha = 1, bold = false, face = font } = {}) {
  // After clear words Safari leaves out the next ones too.
  if (!text || alpha <= 0) return;
  g.save();
  g.globalAlpha *= alpha;
  g.fillStyle = color;
  g.font = `${bold ? 600 : 500} ${size}px ${face}`;
  g.textAlign = align;
  g.textBaseline = "middle";
  g.fillText(text, x, y);
  g.restore();
}
