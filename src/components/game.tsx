"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { vars } from "@/components/bits";
import { Finish } from "@/components/finish";
import { Leave } from "@/components/leave";
import { Signs, type Spots } from "@/components/signs";
import { Start } from "@/components/start";
import { Station } from "@/components/station";
import { vehicles } from "@/data/vehicles";
import { MAX_RUNNING } from "@/lib/game";
import { layoutFor, roomFor, type Layout } from "@/lib/layout";
import { loadNetwork, loadPictures, loadSheets, loadTerrain, pictureVariables, type Sheets } from "@/lib/load";
import { isNight, onNight } from "@/lib/night";
import { money, Round } from "@/lib/round";
import { keepName, type Row } from "@/lib/scores";
import { paintTerrain } from "@/lib/terrain";
import { playing } from "@/lib/traffic";
import { useLoop } from "@/lib/use-loop";
import { nameVisit } from "@/lib/visit";

/** The trains and planes game. A round lasts two minutes: orders stand on cities, and the visitor sends each with one of three vehicles. Nothing of it is drawn before it is opened. */
export function Game() {
  const root = useRef<HTMLElement>(null);
  const [round] = useState(() => new Round());
  useSyncExternalStore(round.subscribe, () => round.version, () => 0);
  /** The game lies over the résumé now, or has done so before. */
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);
  const [failed, setFailed] = useState(false);
  const [layout, setLayout] = useState<Layout | null>(null);
  const night = useSyncExternalStore(onNight, isNight, () => false);
  /** The nickname. Empty for a guest. */
  const [player, setPlayer] = useState("");
  /** The visitor's row on the leaderboard, and the round it was added after. */
  const [added, setAdded] = useState<{ round: number; row: Row } | null>(null);

  useEffect(() => {
    try {
      localStorage.removeItem("transport-game-2"); // A game kept from before rounds had an end.
    } catch {}
  }, []);

  useEffect(() => {
    // A round waits, paused, while the game is closed or its tab is hidden.
    const check = () => {
      setOpen(playing());
      if (playing()) setUsed(true);
      if (!playing() || document.hidden) round.pause();
    };
    window.addEventListener("game", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.removeEventListener("game", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [round]);

  useEffect(() => {
    if (!open || round.network) return;
    loadNetwork().then(
      (network) => {
        round.connect(network);
        setFailed(false);
      },
      () => setFailed(true),
    );
  }, [open, round]);

  useEffect(() => {
    const box = root.current!;
    let before = "";
    const measure = () => {
      const size = [box.clientWidth, box.clientHeight] as const;
      if (size.join() === before || !size[0]) return;
      before = size.join();
      const next = layoutFor(...size);
      round.room = roomFor(next);
      setLayout(next);
    };
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    return () => watch.disconnect();
  }, [round]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      // Enter held down presses once, not whatever has the focus next.
      if (event.repeat && event.key === "Enter") event.preventDefault();
      if ((event.target as Element).closest("input") || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      const { key } = event;
      const live = round.phase === "play" || round.phase === "count";
      // Escape pauses first. Pressed again it leads to the résumé: src/components/modules.tsx.
      if (key === "Escape" && live) {
        event.preventDefault();
        round.pause();
      } else if (key.toLowerCase() === "p") round[live ? "pause" : "resume"]();
      else if (["1", "2", "3"].includes(key)) round.send(Number(key) - 1);
      else if (key === "ArrowRight" || key === "ArrowLeft") {
        if (round.phase !== "play") return;
        event.preventDefault();
        round.step(key === "ArrowRight" ? 1 : -1);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, round]);

  const { phase, number } = round;
  /** What had the focus when the round was paused. */
  const had = useRef<Element | null>(null);
  // The screen or the sign that had the focus is gone.
  const orders = round.waiting.length;
  useEffect(() => {
    if (!open || (phase !== "count" && phase !== "play")) return;
    const before = had.current;
    had.current = null;
    if (document.activeElement !== document.body && !document.activeElement?.closest("dialog")) return;
    const control = before instanceof HTMLElement && root.current!.contains(before) && !before.closest("dialog") && before.checkVisibility({ visibilityProperty: true });
    (control ? before : root.current!.parentElement!).focus({ preventScroll: true });
  }, [open, phase, orders]);

  const begin = (name: string) => {
    setPlayer(name);
    if (name) {
      keepName(name);
      nameVisit(name);
    }
    round.begin();
  };

  const pictures = useMemo(() => (used ? pictureVariables(night) : {}), [used, night]);
  const kind = layout && [layout.stack && "stack", !layout.big && "small", layout.narrow && "narrow", layout.tight && "tight", layout.tiny && "tiny", layout.low && "low", layout.brief && "brief"].filter(Boolean).join(" ");

  return (
    <section
      ref={root}
      className={`game ${kind ?? ""}`}
      style={layout ? { ...vars({ "--u": `${layout.u}px`, "--station": layout.station }), ...pictures } : undefined}
      data-rich={round.balance >= 10_000 || undefined}
      data-paused={phase === "pause" || undefined}
      aria-label="Transport game"
    >
      {used && layout && (
        <>
          <Table round={round} layout={layout} night={night} open={open} root={root} />
          {open && phase === "start" && <Start layout={layout} night={night} onStart={begin} />}
          {open && phase === "pause" && <Pause had={had} onPlay={() => round.resume()} onRestart={() => round.begin()} />}
          {open && phase === "end" && (
            <Finish
              key={round.number}
              round={round}
              layout={layout}
              night={night}
              player={player}
              own={added?.round === round.number ? added.row : null}
              onAdded={(row) => setAdded((other) => (other && other.round > number ? other : { round: number, row }))}
              onRestart={() => round.begin()}
            />
          )}
        </>
      )}
      {failed && (
        <p className="failed">
          The map&apos;s routes didn&apos;t load. Refresh to try again.
        </p>
      )}
      <p className="sr-only" aria-live="polite">
        {round.news}
      </p>
    </section>
  );
}

/** Everything a round is played with: the map, the signs, the corners and the station. */
function Table({ round, layout, night, open, root }: { round: Round; layout: Layout; night: boolean; open: boolean; root: RefObject<HTMLElement | null> }) {
  const [sheets, setSheets] = useState<Sheets | null>(null);
  const [face, setFace] = useState<HTMLImageElement | null>(null);
  const spots = useRef<Spots>(new Map());
  const { u, width, height, frame } = layout;
  const { phase, out, refused } = round;
  /** Before and after a round only the way back can be reached. */
  const away = phase === "start" || phase === "end";

  useEffect(() => {
    if (!open || sheets) return;
    loadSheets().then(setSheets, () => {}); // Without them the map has no vehicles, and the game still works.
  }, [open, sheets]);
  useEffect(() => {
    if (open) loadPictures(night).then((pictures) => setFace(pictures.face), () => {});
  }, [open, night]);

  useLoop(root, round, layout, sheets, face, night, open);
  const size = (h: number) => ({ width, height: h, style: { width: width * u, height: h * u } });

  return (
    <>
      <Land open={open} layout={layout} round={round} night={night} />
      <canvas data-live="map" aria-hidden="true" {...size(frame.height)} />
      <div inert={phase !== "play"} style={{ visibility: away ? "hidden" : undefined }}>
        <Signs root={root} round={round} layout={layout} spots={spots} />
      </div>
      <header className="top">
        <p key={refused} className={`purse wood${refused ? " shake" : ""}`} hidden={away}>
          <i className="coin" />
          <b>{money(round.balance)}</b>
        </p>
        <p role="timer" data-live="time" className="time wood" hidden={away}>
          <canvas data-live="dial" aria-hidden="true" />
          <span className="hours-left">
            <b data-live="hours" /> <span aria-hidden="true">h</span>
            <span className="sr-only">hours left</span>
          </span>
        </p>
        <button type="button" className="pause btn" hidden={away} aria-label={phase === "pause" ? "Continue" : "Pause"} onClick={() => (phase === "pause" ? round.resume() : round.pause())}>
          <i />
        </button>
        <Leave />
      </header>
      <div className="yard" role="img" aria-label={`${out.length} of ${MAX_RUNNING} vehicles are out`} hidden={away}>
        {Array.from({ length: MAX_RUNNING }, (_, i) => (
          <div key={i} className="berth" data-out={out[i]?.vehicle.kind}>
            {out[i] && <i data-vehicle={out[i].vehicle.id} style={vars({ "--row": vehicles.indexOf(out[i].vehicle) })} />}
            <span className="bar">
              <span data-live="bar" />
            </span>
          </div>
        ))}
      </div>
      <Station round={round} layout={layout} spots={spots} inert={phase !== "play"} />
      <canvas data-live="air" className="air" aria-hidden="true" {...size(height)} />
      {phase === "count" && <Countdown onDone={() => round.play()} />}
    </>
  );
}

/** Land and tracks. They are painted once for each window size, and again when night falls, under the live map. */
function Land({ open, layout: { frame, u }, round, night }: { open: boolean; layout: Layout; round: Round; night: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [picture, setPicture] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (open && !picture) Promise.all([loadTerrain(), loadNetwork()]).then(([loaded]) => setPicture(loaded), () => {}); // Without it the map has no land, and the game still works.
  }, [open, picture]);
  useEffect(() => {
    if (picture && round.network) paintTerrain(canvas.current!, picture, frame, round.network, night);
  }, [picture, round, frame, night]);
  return <canvas ref={canvas} data-land aria-hidden="true" style={{ width: frame.width * u, height: frame.height * u }} />;
}

function Countdown({ onDone }: { onDone: () => void }) {
  const [left, setLeft] = useState(3);
  const done = useRef(onDone);
  useEffect(() => {
    const timer = setTimeout(() => (left > 1 ? setLeft(left - 1) : done.current()), 700);
    return () => clearTimeout(timer);
  }, [left]);
  return (
    <p className="countdown" aria-hidden="true">
      {left}
    </p>
  );
}

function Pause({ had, onPlay, onRestart }: { had: RefObject<Element | null>; onPlay: () => void; onRestart: () => void }) {
  const first = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    // Taken here, as what lies under a pause loses the focus a moment later.
    if (!document.activeElement?.closest("dialog")) had.current = document.activeElement;
    first.current!.focus({ preventScroll: true });
  }, [had]);
  return (
    <dialog open className="place dim" aria-label="Paused">
      <div className="sheet">
        <div className="leaf">
          <button ref={first} type="button" className="btn go" onClick={onPlay}>
            Continue
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              had.current = null;
              onRestart();
            }}
          >
            New round
          </button>
        </div>
      </div>
    </dialog>
  );
}
