"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { money } from "@/components/panel";
import { addScore, lastName, topScores, type Row } from "@/lib/scores";

/** The end of a game: the result, the leaderboard, and a place on it for those who want one. */
export function Finish(props: { balance: number; delivered: number; onRestart: () => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  /** Null until it loads. If it never does, the dialog works without it. */
  const [rows, setRows] = useState<Row[] | null>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "added">("idle");
  const [problem, setProblem] = useState("");

  useEffect(() => {
    dialog.current!.showModal();
    topScores().then(setRows, () => {});
  }, []);

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("player"));
    setStatus("sending");
    setProblem("");
    try {
      await addScore(name, props.balance);
      setStatus("added");
      topScores().then(setRows, () => {});
    } catch (error) {
      setStatus("idle");
      setProblem(error instanceof Error && error.name === "Error" ? error.message : "That didn't work. Try again.");
    }
  }

  return (
    <dialog ref={dialog} className="finish" aria-labelledby="result" onClose={props.onClose}>
      <h2 id="result" className="text-2xl font-semibold tabular-nums">
        {money(props.balance)}, {props.delivered} delivered
      </h2>

      {rows && status !== "added" && (
        <form onSubmit={add} className="mt-4">
          <label htmlFor="player">Name</label>
          <div className="mt-1 flex gap-1">
            <input id="player" name="player" required maxLength={20} defaultValue={lastName()} autoComplete="nickname" />
            <button className="finish-main" disabled={status === "sending"}>
              Add my score
            </button>
          </div>
          <p className="mt-2 text-sm text-muted">Your name and city will appear on the leaderboard.</p>
        </form>
      )}
      <p role="status" className="text-sm font-medium">
        {problem || (status === "added" && "Added.")}
      </p>

      {rows && rows.length > 0 && (
        <ol className="finish-rows" aria-label="Leaderboard">
          {rows.slice(0, 10).map((row, i) => (
            <li key={i}>
              <span className="tabular-nums text-muted">{i + 1}</span>
              <span className="truncate">
                <bdi>{row.name}</bdi>
                {(row.city || row.country) && <bdi className="text-muted"> {row.city ?? countryName(row.country!)}</bdi>}
              </span>
              <span className="font-semibold tabular-nums">{money(row.score)}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-6 flex gap-1">
        <button type="button" className="finish-main" onClick={props.onRestart}>
          New game
        </button>
        <button type="button" className="finish-other" onClick={() => dialog.current!.close()}>
          Keep playing
        </button>
      </div>
    </dialog>
  );
}

function countryName(code: string) {
  return new Intl.DisplayNames("en", { type: "region" }).of(code) ?? code;
}
