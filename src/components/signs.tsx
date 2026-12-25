"use client";

import { useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { CargoIcon, Hours } from "@/components/bits";
import { isLate, planTrip, wholeHours, type Order } from "@/lib/game";
import { coverOf, flagAt, paidAt, placeName, placeSign, type Box, type Layout, type Spot } from "@/lib/layout";
import type { Network } from "@/lib/rail";
import { money, type Round } from "@/lib/round";

export type Spots = Map<number, Spot>;

/** What stands on the map: a signpost for each order, the goal's flag, the two names, and money that has come in. */
export function Signs({ root, round, layout, spots }: { root: RefObject<HTMLElement | null>; round: Round; layout: Layout; spots: RefObject<Spots> }) {
  const { waiting, held, target, network, paid, version } = round;
  const { u } = layout;
  const signs = useRef(new Map<number, HTMLButtonElement>());
  const [placed, setPlaced] = useState<{ layout: Layout; spots: Spots; corners: Box[] }>({ layout, spots: new Map(), corners: [] });

  // A sign is as wide as its words, so it is measured, then placed before anything is drawn. It keeps its place until the window changes.
  useLayoutEffect(() => {
    if (!network) return;
    const kept = placed.layout === layout ? waiting.filter(({ id }) => placed.spots.has(id)) : [];
    if (kept.length === waiting.length && placed.layout === layout) return;
    const from = root.current!.getBoundingClientRect();
    const corners = [...root.current!.querySelectorAll(".top > *, .yard")]
      .map((el) => el.getBoundingClientRect())
      .filter(({ width }) => width)
      .map((box) => ({ x: (box.left - from.left) / u, y: (box.top - from.top) / u, w: box.width / u, h: box.height / u }));
    const next: Spots = new Map(kept.map(({ id }) => [id, placed.spots.get(id)!]));
    for (const order of waiting) {
      const sign = signs.current.get(order.id);
      if (next.has(order.id) || !sign) continue;
      const size = { w: Math.ceil(sign.offsetWidth / u), h: Math.ceil(sign.offsetHeight / u) };
      next.set(order.id, placeSign(network, layout, order, size, [...corners, ...next.values()]));
    }
    spots.current = next;
    setPlaced({ layout, spots: next, corners });
  }, [root, spots, network, waiting, layout, placed, u, version]);

  const ready = placed.layout === layout ? waiting.filter(({ id }) => placed.spots.has(id)) : [];
  return (
    <div className="signs" role="group" aria-label="Orders">
      {network && target && ready.includes(target) && (
        <Names network={network} layout={layout} order={target} taken={placed.corners} spots={ready.map(({ id }) => placed.spots.get(id)!)} />
      )}
      {waiting.map((order) => {
        const spot = placed.layout === layout ? placed.spots.get(order.id) : undefined;
        const post = spot && (spot.up ? { top: spot.y + spot.h - 1, height: spot.cy - 1 - spot.y - spot.h } : { top: spot.cy + 2, height: spot.y - spot.cy - 1 });
        return (
          <div key={order.id} style={spot ? undefined : { visibility: "hidden" }}>
            {spot && post && <span className="post" style={{ left: (spot.cx - 2) * u, top: post.top * u, height: post.height * u }} />}
            <button
              ref={(sign) => {
                if (sign) signs.current.set(order.id, sign);
                else signs.current.delete(order.id);
              }}
              type="button"
              className="order"
              style={spot && { left: spot.x * u, top: spot.y * u }}
              aria-pressed={order === target}
              aria-label={`${order.name}, ${order.from} to ${order.to}, pays ${money(order.pay)} within ${round.timeOf(order).hours} hours`}
              onClick={() => round.choose(order)}
            >
              <CargoIcon name={order.name} />
              <span>
                {held && network ? (
                  <Estimate round={round} network={network} order={order} brief={layout.brief} />
                ) : (
                  <>
                    <span className="pay">+{money(order.pay)}</span>
                    {!layout.brief && (
                      <span className="way">
                        <i className="arrow" />
                        <span>{order.to}</span>
                        <Hours round={round} order={order} />
                      </span>
                    )}
                  </>
                )}
              </span>
            </button>
          </div>
        );
      })}
      {network &&
        paid.map(({ id, city, pay }) => {
          const { x, y } = paidAt(network, layout, city);
          return (
            <span key={id} className="paid large" aria-hidden="true" style={{ left: x * u, top: y * u }}>
              +{money(pay)}
            </span>
          );
        })}
    </div>
  );
}

/** What the vehicle being dragged would charge for this order, and how long it would take. */
function Estimate({ round, network, order, brief }: { round: Round; network: Network; order: Order; brief: boolean }) {
  const offer = planTrip(network, round.held!.vehicle, order);
  const obstacle = round.obstacle(offer);
  const late = isLate(order, offer, round.clock);
  return (
    <>
      <span className={`pay${obstacle === "dear" ? " bad" : ""}`}>{money(offer.cost)}</span>
      {!brief && (
        <span className={`way${obstacle === "slow" || late ? " bad" : ""}`}>
          <span>
            {wholeHours(offer)} h{obstacle === "slow" ? ", too long" : late ? ", late" : ""}
          </span>
        </span>
      )}
    </>
  );
}

/** The goal's flag, and the names of the goal and the start, clear of the signs. */
function Names({ network, layout, order, taken, spots }: { network: Network; layout: Layout; order: Order; taken: Box[]; spots: Spot[] }) {
  const { u } = layout;
  const flag = flagAt(network, layout, order.to);
  const pen = useMemo(() => {
    const brush = document.createElement("canvas").getContext("2d")!;
    brush.font = `${9.3334 * u}px ${getComputedStyle(document.documentElement.querySelector(".game")!).fontFamily}`;
    return brush;
  }, [u]);
  const cover = [...taken, ...coverOf(spots, flag)];
  const names = [order.to, order.from].map((city) => {
    const box = placeName(network, layout, city, pen.measureText(city).width / u, cover);
    cover.push(box);
    return { city, box };
  });
  return (
    <>
      <span className="flag" style={{ left: flag.x * u, top: flag.y * u, width: flag.w * u, height: flag.h * u, transform: flag.turned ? "scaleX(-1)" : undefined }} />
      {names.map(({ city, box }) => (
        <span key={city} className="map-name" aria-hidden="true" style={{ left: box.x * u, top: box.y * u }}>
          {city}
        </span>
      ))}
    </>
  );
}
