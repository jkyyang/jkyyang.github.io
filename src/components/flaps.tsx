"use client";

import { useEffect, useState } from "react";

// The order of the cards on each drum, as on a station split-flap board.
const DRUM = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789,.-";
const STEP_MS = 38;

const next = (shown: string, goal: string) => {
  if (shown === goal) return shown;
  if (!DRUM.includes(goal)) return goal;
  return DRUM[(DRUM.indexOf(shown) + 1) % DRUM.length];
};

/** Turns each letter through the drum, one card at a time, until it reaches `text`. */
export function useFlaps(text: string) {
  const [state, setState] = useState({ shown: text, before: text });
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setState({ shown: text, before: text });
      return;
    }
    const timer = setInterval(() => {
      setState(({ shown }) => {
        if (shown === text) {
          clearInterval(timer);
          return { shown, before: shown };
        }
        const letters = [...text].map((goal, i) => next(shown[i] ?? " ", goal));
        return { shown: letters.join(""), before: shown.padEnd(text.length) };
      });
    }, STEP_MS);
    return () => clearInterval(timer);
  }, [text]);
  return state;
}

/** A row of split-flap cards. Decorative: put the same words in readable text beside it. */
export function Flaps({ text, length }: { text: string; length: number }) {
  const { shown, before } = useFlaps(text.toUpperCase().slice(0, length).padEnd(length));
  return (
    <span className="flaps" style={{ gridTemplateColumns: `repeat(${length}, minmax(0, 1fr))` }} aria-hidden="true">
      {[...shown].map((letter, i) => {
        const old = before[i] ?? " ";
        return (
          <span key={i} className="flap">
            <span className="flap-top">{letter}</span>
            <span className="flap-bottom">{old}</span>
            {letter !== old && (
              <span key={letter} className="flap-leaf">
                <span className="flap-top">{old}</span>
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

const CARD = { w: 16, h: 26, gap: 2, edge: 4 };
export const LABEL_HEIGHT = CARD.h + 2 * CARD.edge;
export const labelWidth = (text: string) => text.length * (CARD.w + CARD.gap) - CARD.gap + 2 * CARD.edge;

/** The same cards as SVG, for a city's name on the map. `x` and `y` are the top left corner. */
export function FlapLabel({ text, x, y, size }: { text: string; x: number; y: number; size: number }) {
  const { shown } = useFlaps(text.toUpperCase());
  const { w, h, gap, edge } = CARD;
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <rect width={labelWidth(shown)} height={LABEL_HEIGHT} fill="#05080f" rx="3" />
      {[...shown].map((letter, i) => (
        <g key={i} transform={`translate(${edge + i * (w + gap)} ${edge})`}>
          <rect width={w} height={h} rx="1.5" fill="#23262d" />
          <rect width={w} height={h / 2} rx="1.5" fill="#30343d" />
          <text x={w / 2} y={h / 2 + 7} textAnchor="middle" className="flap-type" fontSize="19" fill="#fff">
            {letter}
          </text>
          <rect y={h / 2 - 0.6} width={w} height="1.2" fill="#05080f" />
        </g>
      ))}
    </g>
  );
}
