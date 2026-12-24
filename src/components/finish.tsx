"use client";

import { useState, type FormEvent } from "react";
import { CargoIcon, vars } from "@/components/bits";
import { Board, placeIn, useBoard } from "@/components/board";
import { Place } from "@/components/place";
import { fleet } from "@/lib/game";
import type { Layout } from "@/lib/layout";
import { money, type Round } from "@/lib/round";
import { addScore, NAME_LENGTH, type Row } from "@/lib/scores";

const ordinal = (n: number) => {
  const ending = { one: "st", two: "nd", few: "rd" } as Record<string, string>;
  return n + (ending[new Intl.PluralRules("en", { type: "ordinal" }).select(n)] ?? "th");
};

/** The end of a round: the result, the leaderboard, and a place on it for those who want one. */
export function Finish(props: {
  round: Round;
  layout: Layout;
  night: boolean;
  player: string;
  /** The visitor's row, once it is added. The game keeps it, as this screen goes while the résumé is open. */
  own: Row | null;
  onAdded: (row: Row) => void;
  onRestart: () => void;
}) {
  const { own, layout } = props;
  const { balance, goods, best } = props.round;
  const { stack, height, low } = layout;
  const side = low && !stack;
  const [rows, load] = useBoard();
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState("");
  const place = placeIn(rows, own);
  // The form takes the room of the pictures on a small screen.
  const room = height - (own ? 0 : stack ? 62 : 0);

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const name = String(new FormData(form).get("player"));
    setSending(true);
    setProblem("");
    try {
      const row = await addScore(name, balance);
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
    <Place title={place < 0 ? "Time's up" : `${ordinal(place + 1)} place`} layout={layout} night={props.night}>
      <div className="leaf late">
        <p className="sum">
          {props.player && <bdi>{props.player}</bdi>}
          <strong>{money(balance)}</strong>
          {goods.length} delivered
        </p>
        {goods.length > 0 && (!stack || room > 340) && (
          <p className="goods" aria-hidden="true">
            {goods.slice(0, stack ? 8 : 14).map((name, i) => (
              <CargoIcon key={i} name={name} />
            ))}
          </p>
        )}
        {best && best.profit > 0 && !side && (!stack || room > 300) && (
          <p className={`best ${best.vehicle.kind}`} style={vars({ "--place": `var(--f-place-${best.vehicle.kind === "train" ? 1 : 3})` })}>
            <span className="vehicle" data-vehicle={best.vehicle.id} style={vars({ "--row": fleet[best.vehicle.kind].indexOf(best.vehicle) })} />
            <span className="tag">Best trip +{money(best.profit)}</span>
          </p>
        )}
      </div>
      <div className="leaf late">
        {!own && (
          <form onSubmit={add}>
            <label htmlFor="player">Nickname</label>
            <div className="add">
              <input id="player" name="player" className="field" required pattern=".*\S.*" maxLength={NAME_LENGTH} defaultValue={props.player} autoComplete="nickname" enterKeyHint="send" />
              <button className="btn go">Add my score</button>
            </div>
            <p className="fine">Your name and city will appear on the leaderboard</p>
          </form>
        )}
        <p role="status" className={problem || place < 0 ? undefined : "sr-only"}>
          {problem || (own && "Added.")}
        </p>
        {rows?.length !== 0 && <Board rows={rows} best={side ? (own ? 3 : 1) : own && !stack ? 4 : 3} own={own} />}
        <button type="button" className="btn go" onClick={props.onRestart}>
          Play again
        </button>
      </div>
    </Place>
  );
}
