import { useCallback, useEffect, useRef, useState } from "react";
import { vars } from "@/components/bits";
import { money } from "@/lib/round";
import { topScores, type Row } from "@/lib/scores";

/** The leaderboard's rows, and a way to load them again. Null until they load, and empty if they never do. */
export function useBoard() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const asked = useRef(0);
  const load = useCallback(() => {
    // Answers can come in another order than the questions. Only the last question's counts.
    const own = ++asked.current;
    const set = (next: (had: Row[] | null) => Row[]) => own === asked.current && setRows(next);
    topScores().then((rows) => set(() => rows), () => set((had) => had ?? []));
  }, []);
  useEffect(load, [load]);
  return [rows, load] as const;
}

const same = (a: Row, b: Row) => a.name === b.name && a.score === b.score && a.city === b.city && a.country === b.country;
export const placeIn = (rows: Row[] | null, own: Row | null) => (rows && own ? rows.findIndex((row) => same(row, own)) : -1);

const MEDALS = ["gold", "silver", "bronze"];
/** Longer names are written small, and so are those that the pixel font has no letters for: other fonts' are taller. */
const SHORT = /^[\x20-\x7e]{1,8}$/;

/** The first `best` rows. The visitor's own is always among them, at its place. Their room is kept free until they load. With `blanks`, places nobody has taken yet stand at $0. */
export function Board({ rows, best, own = null, blanks = false }: { rows: Row[] | null; best: number; own?: Row | null; blanks?: boolean }) {
  const at = placeIn(rows, own);
  const shown = (rows ?? []).map((row, i) => ({ row, i })).filter(({ i }) => i === at || i < (at >= best ? best - 1 : best));
  return (
    <ol className="leaders" aria-label="Leaderboard" style={vars({ "--rows": best })}>
      {shown.map(({ row, i }) => {
        const city = row.city ?? (row.country && countryName(row.country));
        return (
          <li key={i} aria-current={i === at || undefined}>
            {i < 3 ? <i role="img" aria-label={String(i + 1)} style={{ backgroundImage: `var(--f-medal-${MEDALS[i]})` }} /> : <em>{i + 1}</em>}
            <div>
              <bdi className={SHORT.test(row.name) ? "short" : undefined}>{row.name}</bdi>
              {city && <bdi className="from">{city}</bdi>}
            </div>
            <b>{money(row.score)}</b>
          </li>
        );
      })}
      {blanks &&
        rows &&
        MEDALS.slice(rows.length, best).map((medal, i) => (
          <li key={medal}>
            <i role="img" aria-label={String(rows.length + i + 1)} style={{ backgroundImage: `var(--f-medal-${medal})` }} />
            <div />
            <b>{money(0)}</b>
          </li>
        ))}
    </ol>
  );
}

function countryName(code: string) {
  return new Intl.DisplayNames("en", { type: "region" }).of(code) ?? code;
}
