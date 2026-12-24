"use client";

import type { FormEvent } from "react";
import { Board, useBoard } from "@/components/board";
import { Dialog } from "@/components/dialog";
import { money } from "@/components/panel";
import { BALANCE, ROUND } from "@/lib/game";
import { lastName, NAME_LENGTH } from "@/lib/scores";

/** Before the first round: a nickname for those who give one. Nothing here waits for the network. */
export function Start({ onStart }: { onStart: (name: string) => void }) {
  const [rows] = useBoard();

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onStart(String(new FormData(event.currentTarget).get("player")).trim());
  }

  return (
    <Dialog title={`${ROUND / 60} minutes, ${money(BALANCE)}`}>
      <form onSubmit={start} className="mt-4">
        <label htmlFor="player">Nickname</label>
        <div className="mt-1 flex flex-wrap gap-1">
          <input id="player" name="player" required pattern=".*\S.*" maxLength={NAME_LENGTH} defaultValue={lastName()} autoComplete="nickname" />
          <button className="finish-main">Start</button>
        </div>
        <p className="mt-2 text-sm text-muted">Start sends Jack your nickname with your visit record.</p>
      </form>
      <Board rows={rows} best={3} />
      <div className="finish-actions">
        <button type="button" onClick={() => onStart("")}>
          Play without a name
        </button>
        <a href="#about">Résumé</a>
      </div>
    </Dialog>
  );
}
