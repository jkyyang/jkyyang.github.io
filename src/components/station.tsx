"use client";

import { useRef, type FocusEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { CargoIcon, Hours, vars } from "@/components/bits";
import type { Spots } from "@/components/signs";
import { vehicles } from "@/data/vehicles";
import { fleet, isLate, MAX_RUNNING, wholeHours, type Offer, type Order } from "@/lib/game";
import type { Layout } from "@/lib/layout";
import { money, type Obstacle, type Round } from "@/lib/round";

/** The three bays. They never change places: a slow train, a faster one, a plane. */
const BAYS = ["train", "train", "plane"] as const;
/** How far the pointer moves before a press becomes a drag, in pixels. */
const SLACK = 10;

/** Under the map: the chosen order on the roof, and three vehicles for it. A press sends one, and so does a drag onto any order. */
export function Station({ round, layout, spots, inert }: { round: Round; layout: Layout; spots: RefObject<Spots>; inert: boolean }) {
  const ghost = useRef<HTMLDivElement>(null);
  /** The pointer that can drag, only one at a time. */
  const pointer = useRef<number | null>(null);
  /** What stood in each bay when a finger or button last went down on it. A click sends only that. */
  const pressed = useRef<(Offer | null | undefined)[]>([]);
  const { held, noted } = round;

  const press = (event: ReactPointerEvent<HTMLButtonElement>, bay: number) => {
    if (event.button !== 0) return;
    const { offer } = round.bays[bay];
    pressed.current[bay] = offer;
    if (pointer.current !== null) return;
    const id = event.pointerId;
    let dragged = false;
    pointer.current = id;
    const [x0, y0] = [event.clientX, event.clientY];
    // The finger hides what is under it, so there the vehicle runs ahead of it.
    const ahead = event.pointerType === "mouse" ? 0 : 18;
    const from = event.currentTarget.closest(".game")!.getBoundingClientRect();
    const { u, stack } = layout;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);

    const move = (now: PointerEvent) => {
      if (now.pointerId !== id) return;
      if (!dragged) {
        if (!offer || Math.hypot(now.clientX - x0, now.clientY - y0) < SLACK) return;
        dragged = true;
        // A click can follow the drag. It isn't a choice.
        pressed.current[bay] = undefined;
        round.pick(bay, offer);
      }
      // Another vehicle has come into the bay since the press, or a pause took this one away.
      if (round.held !== offer) return;
      const [x, y] = [(now.clientX - from.left) / u, (now.clientY - from.top) / u - ahead];
      let least = stack ? 26 : 40;
      let over: Order | null = null;
      for (const order of round.waiting) {
        const spot = spots.current.get(order.id);
        if (!spot) continue;
        const far = Math.hypot(x - Math.max(spot.x, Math.min(spot.x + spot.w, x)), y - Math.max(spot.y, Math.min(spot.y + spot.h, y)));
        if (far < least) [least, over] = [far, order];
      }
      round.carry(over);
      // Over an order the vehicle stands on its sign, or under it.
      const spot = over && spots.current.get(over.id);
      const [left, top] = spot ? [spot.x + spot.w / 2 - 24, spot.y > 20 ? spot.y - 16 : spot.y + spot.h] : [x - 24, y - 8];
      ghost.current!.style.transform = `translate(${Math.round(left) * u}px, ${Math.round(top) * u}px)`;
    };
    const stop = (now: PointerEvent) => {
      if (now.pointerId !== id) return;
      pointer.current = null;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      if (round.held === offer) round.drop(now.type === "pointerup");
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
  };

  /** A key sends what is in the bay. A click does too, if it is what was pressed. */
  const choose = (event: ReactMouseEvent, bay: number) => {
    const was = pressed.current[bay];
    pressed.current[bay] = undefined;
    if (!event.detail || was === round.bays[bay].offer) round.send(bay);
  };

  return (
    <>
      <section className="station" aria-label="Trains and planes" inert={inert}>
        <div className="roof">{noted && <Note round={round} order={noted} />}</div>
        <div className="slots">
          {BAYS.map((kind, i) => (
            <Slot key={i} round={round} kind={kind} bay={i} onPress={press} onSend={choose} />
          ))}
        </div>
      </section>
      <div ref={ghost} className="ghost" data-vehicle={held?.vehicle.id} hidden={!held} style={held ? vars({ "--row": vehicles.indexOf(held.vehicle) }) : undefined} />
    </>
  );
}

function Note({ round, order }: { round: Round; order: Order }) {
  return (
    <div className="note">
      <CargoIcon name={order.name} />
      <div className="what">
        <p className="large">{order.name}</p>
        <p className="way">
          {order.from}
          <i className="arrow" />
          {order.to}
        </p>
      </div>
      <div className="end">
        <p className="pay large">+{money(order.pay)}</p>
        <p className="due large">
          <i className="clock" />
          <Hours round={round} order={order} />
        </p>
      </div>
    </div>
  );
}

/** What is written over a vehicle. Nothing, unless something goes wrong. */
function warning(obstacle: Obstacle, order: Order, late: boolean) {
  if (obstacle === "full") return `All ${MAX_RUNNING} are out`;
  if (obstacle === "slow") return "Too long";
  return late && !obstacle ? `Late, pays ${money(order.pay / 2)}` : "";
}

function Slot({ round, kind, bay, onPress, onSend }: {
  round: Round;
  kind: "train" | "plane";
  bay: number;
  onPress: (event: ReactPointerEvent<HTMLButtonElement>, bay: number) => void;
  onSend: (event: ReactMouseEvent, bay: number) => void;
}) {
  const { offer, gone } = round.bays[bay];
  const { noted, held, shown } = round;
  const common = {
    type: "button",
    className: `slot ${kind}`,
    style: vars({ "--place": `var(--f-place-${bay + 1})` }),
    onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => onPress(event, bay),
    onPointerEnter: (event: ReactPointerEvent) => event.pointerType === "mouse" && round.point("mouse", bay),
    onPointerLeave: () => round.point("mouse", null),
    onFocus: (event: FocusEvent<HTMLElement>) => event.target.matches(":focus-visible") && round.point("focus", bay),
    onBlur: () => round.point("focus", null),
  } as const;
  if (!offer || !noted)
    return (
      <button {...common} data-empty aria-disabled aria-label={`${bay + 1}. No order`}>
        <span className="scenery" />
        <span className="strip" />
      </button>
    );
  const obstacle = gone ? null : round.obstacle(offer);
  const late = isLate(noted, offer, round.clock);
  const tag = gone ? "" : warning(obstacle, noted, late);
  const { vehicle, cost } = offer;
  return (
    <button
      {...common}
      data-gone={gone || undefined}
      data-held={(held && held === offer) || undefined}
      data-late={late || undefined}
      data-dear={obstacle === "dear" || undefined}
      data-shown={(!held && !gone && !obstacle && shown === offer) || undefined}
      aria-disabled={obstacle !== null}
      aria-label={`${bay + 1}. ${vehicle.name}, ${wholeHours(offer)} hours, ${money(cost)}, ${obstacle === "dear" ? "not enough money" : tag || "on time"}`}
      onClick={(event) => onSend(event, bay)}
    >
      <span className="scenery">
        <span key={`${noted.id} ${vehicle.id}`} className="vehicle" data-vehicle={vehicle.id} style={vars({ "--row": fleet[kind].indexOf(vehicle) })} />
        {tag && <span className="tag">{tag}</span>}
      </span>
      <span className="strip">
        <span className="keycap">
          <b>{bay + 1}</b>
        </span>
        <span className="who">{vehicle.name}</span>
        <span className="takes">
          <i className="clock" />
          {wholeHours(offer)} h
        </span>
        <span className="price">{money(cost)}</span>
      </span>
    </button>
  );
}
