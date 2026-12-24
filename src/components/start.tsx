"use client";

import type { FormEvent } from "react";
import { Board, useBoard } from "@/components/board";
import { Place } from "@/components/place";
import type { Layout } from "@/lib/layout";
import { lastName, NAME_LENGTH } from "@/lib/scores";

/** Before the first round: a nickname for those who give one. Nothing here waits for the network. */
export function Start({ layout, night, onStart }: { layout: Layout; night: boolean; onStart: (name: string) => void }) {
  const [rows] = useBoard();

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onStart(String(new FormData(event.currentTarget).get("player")).trim());
  }

  return (
    <Place title="Trains & Planes" layout={layout} night={night}>
      <div className="leaf">
        <form onSubmit={start}>
          <label htmlFor="player">Nickname</label>
          <input id="player" name="player" className="field" required pattern=".*\S.*" maxLength={NAME_LENGTH} defaultValue={lastName()} autoComplete="nickname" enterKeyHint="go" />
          <button className="btn go">Start</button>
          <p className="fine">Start sends Jack your nickname with your visit record.</p>
        </form>
        <button type="button" className="btn quiet" onClick={() => onStart("")}>
          Play without a name
        </button>
      </div>
      {rows?.length !== 0 && (
        <div className="leaf">
          <Board rows={rows} best={3} />
        </div>
      )}
    </Place>
  );
}
