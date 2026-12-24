"use client";

import { useState, type FormEvent } from "react";
import { Board, useBoard } from "@/components/board";
import { Dialog } from "@/components/dialog";
import { money } from "@/components/panel";
import { addScore, NAME_LENGTH, type Row } from "@/lib/scores";

/** The end of a round: the result, the leaderboard, and a place on it for those who want one. */
export function Finish(props: {
  balance: number;
  delivered: number;
  player: string;
  /** The visitor's row, once it is added. The game keeps it, as this dialog goes while the résumé is open. */
  own: Row | null;
  onAdded: (row: Row) => void;
  onRestart: () => void;
}) {
  const { own } = props;
  const [rows, load] = useBoard();
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState("");

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const name = String(new FormData(form).get("player"));
    setSending(true);
    setProblem("");
    try {
      const row = await addScore(name, props.balance);
      // The form goes, and the focus with it.
      if (form.contains(document.activeElement)) form.closest("dialog")!.querySelector("h2")!.focus();
      props.onAdded(row);
      load();
    } catch (error) {
      setProblem(error instanceof Error && error.name === "Error" ? error.message : "That didn't work. Try again.");
    }
    setSending(false);
  }

  return (
    <Dialog title={`${money(props.balance)}, ${props.delivered} delivered`}>
      {!own && (
        <form onSubmit={add} className="mt-4">
          <label htmlFor="player">Nickname</label>
          <div className="mt-1 flex flex-wrap gap-1">
            <input id="player" name="player" required maxLength={NAME_LENGTH} defaultValue={props.player} autoComplete="nickname" />
            <button className="finish-main">Add my score</button>
          </div>
          <p className="mt-2 text-sm text-muted">Your name and city will appear on the leaderboard.</p>
        </form>
      )}
      <p role="status" className="text-sm font-medium">
        {problem || (own && "Added.")}
      </p>
      <Board rows={rows} best={5} own={own} />
      <div className="finish-actions">
        <button type="button" className="finish-main" onClick={props.onRestart}>
          New game
        </button>
        <a href="#about">Résumé</a>
      </div>
    </Dialog>
  );
}
