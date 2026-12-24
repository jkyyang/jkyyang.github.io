"use client";

import type { CSSProperties, PointerEvent, ReactNode } from "react";
import { vehicles, type Vehicle } from "@/data/vehicles";
import { fleet, isLate, planTrip, type Order, type Trip } from "@/lib/game";
import type { Network } from "@/lib/rail";

export const money = (amount: number) => `$${amount.toLocaleString("en-CA")}`;
export const hours = (count: number) => `${Math.round(count)} ${Math.round(count) === 1 ? "hour" : "hours"}`;

interface Offer {
  vehicle: Vehicle;
  trip: Trip;
}

/** Every vehicle's offer for an order, cheapest first, in groups: on time, late, more than the visitor has, and too slow for the hours left. */
export function compare(network: Network, order: Order, balance: number, left: number) {
  const offers = [...fleet.train, ...fleet.plane]
    .map((vehicle) => ({ vehicle, trip: planTrip(network, vehicle, order) }))
    .filter((offer): offer is Offer => offer.trip !== null)
    .sort((a, b) => a.trip.cost - b.trip.cost || a.trip.hours - b.trip.hours);
  const possible = offers.filter(({ trip }) => trip.hours <= left);
  const affordable = possible.filter(({ trip }) => trip.cost <= balance);
  return [
    { title: "On time", offers: affordable.filter(({ trip }) => !isLate(order, trip.hours)) },
    { title: "Late, pays half", offers: affordable.filter(({ trip }) => isLate(order, trip.hours)) },
    { title: "Too expensive", offers: possible.filter(({ trip }) => trip.cost > balance), closed: true },
    { title: "After the end", offers: offers.filter(({ trip }) => trip.hours > left), closed: true },
  ].filter((group) => group.offers.length > 0);
}

/** The column beside the map: the score, the chosen order, and what each vehicle would charge for it. */
export function Panel(props: {
  children: ReactNode;
  order: Order | null;
  groups: ReturnType<typeof compare>;
  /** The vehicle pointed at, or the first one. */
  shown: Vehicle | null;
  /** All the vehicles that can be out at once are out. */
  full: boolean;
  /** Hours left. An offer that has become too slow is closed where it stands. */
  left: number;
  onPress: (event: PointerEvent, vehicle: Vehicle) => void;
  onPick: (vehicle: Vehicle) => void;
  onPoint: (vehicle: Vehicle | null) => void;
}) {
  const { order, shown } = props;
  return (
    <div className="panel">
      {props.children}
      {order && (
        <>
          <div className="panel-order">
            <p className="font-semibold">
              {order.name}, {order.from} to {order.to}
            </p>
            <p>
              Pays {money(order.pay)} within {hours(order.within)}
            </p>
          </div>
          <div className="panel-show" aria-hidden="true">
            {shown && (
              <div
                className={shown.kind}
                data-vehicle={shown.id}
                style={{ "--row": `${-90 * vehicles.indexOf(shown)}px`, "--small": `url(/art/sprites/${shown.id}-0.png)` } as CSSProperties}
              />
            )}
          </div>
          <div key={order.id} className="offers" data-drag onPointerLeave={() => props.onPoint(null)}>
            {props.groups.map((group) => (
              <section key={group.title} aria-label={group.title}>
                <h2>{props.full && !group.closed ? "All vehicles are out" : group.title}</h2>
                {group.offers.map(({ vehicle, trip }) => (
                  <button
                    key={vehicle.id}
                    type="button"
                    className="offer"
                    disabled={group.closed || props.full || trip.hours > props.left}
                    onPointerDown={(event) => props.onPress(event, vehicle)}
                    onPointerEnter={(event) => event.pointerType === "mouse" && props.onPoint(vehicle)}
                    onFocus={() => props.onPoint(vehicle)}
                    onClick={() => props.onPick(vehicle)}
                  >
                    <Side vehicle={vehicle} />
                    <span className="leading-tight">{vehicle.name}</span>
                    <span className="offer-time">{hours(trip.hours)}</span>
                    <span className="offer-price">{money(trip.cost)}</span>
                  </button>
                ))}
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** A vehicle from the side. A train shows its front end. */
export function Side({ vehicle }: { vehicle: Vehicle }) {
  return <span className="side" data-vehicle={vehicle.id} style={{ backgroundPositionY: -32 * vehicles.indexOf(vehicle) }} />;
}
