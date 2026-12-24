import { useCallback, useEffect, useState } from "react";
import { money } from "@/components/panel";
import { topScores, type Row } from "@/lib/scores";

/** The leaderboard's rows, and a way to load them again. Null until they load, and empty if they never do. */
export function useBoard() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const load = useCallback(() => topScores().then(setRows, () => setRows((had) => had ?? [])), []);
  useEffect(() => void load(), [load]);
  return [rows, load] as const;
}

const same = (a: Row, b: Row) => a.name === b.name && a.score === b.score && a.city === b.city && a.country === b.country;

/** The first `best` rows, and the visitor's own one at its place. Their room is kept free until they load. */
export function Board({ rows, best, own }: { rows: Row[] | null; best: number; own?: Row | null }) {
  if (rows?.length === 0) return null;
  const at = rows && own ? rows.findIndex((row) => same(row, own)) : -1;
  return (
    <ol className="finish-rows" aria-label="Leaderboard" style={rows ? undefined : { height: best * 32 }}>
      {rows?.map(
        (row, i) =>
          (i < best || i === at) && (
            <li key={i} aria-current={i === at || undefined}>
              <span className="tabular-nums text-muted">{i + 1}</span>
              <span className={i === at ? "" : "truncate"}>
                <bdi>{row.name}</bdi>
                {(row.city || row.country) && <bdi className="text-muted"> {row.city ?? countryName(row.country!)}</bdi>}
              </span>
              <span className="font-semibold tabular-nums">{money(row.score)}</span>
            </li>
          ),
      )}
    </ol>
  );
}

function countryName(code: string) {
  return new Intl.DisplayNames("en", { type: "region" }).of(code) ?? code;
}
