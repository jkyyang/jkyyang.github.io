"use client";

import { Flaps } from "@/components/flaps";
import { Stamp } from "@/components/stamp";
import type { Vehicle } from "@/data/vehicles";
import { isLate, type Order, type Trip } from "@/lib/game";

export const money = (amount: number) => `$${amount.toLocaleString("en-CA")}`;
export const hours = (count: number) => `${Math.round(count)} ${Math.round(count) === 1 ? "hour" : "hours"}`;

export interface Way {
  kind: Vehicle["kind"];
  vehicle: Vehicle;
  trip: Trip | null;
}

/** The order the visitor picked up, and the two ways to send it. */
export function Ticket(props: {
  order: Order;
  ways: Way[];
  balance: number;
  full: boolean;
  onSend: (way: Way) => void;
  onTurn: (kind: Way["kind"], by: number) => void;
}) {
  const { order, ways, balance, full } = props;
  return (
    <div className="ticket" role="group" aria-label={`${order.name}, ${order.from} to ${order.to}`}>
      <Stamp key={order.to} city={order.to} className="ticket-stamp" />
      <p className="text-lg font-semibold leading-tight">{order.name} to</p>
      <div className="relative mt-1.5">
        <Flaps text={order.to} />
        <span className="sr-only">{order.to}</span>
      </div>
      <p className="mt-2 flex items-baseline justify-between gap-3 leading-tight">
        <span>Within {hours(order.within)}</span>
        <span className="text-xl font-semibold leading-none">{money(order.pay)}</span>
      </p>
      <div className="mt-2.5 grid grid-cols-2 gap-2">
        {ways.map((way) => {
          const { kind, vehicle, trip } = way;
          const short = trip !== null && trip.cost > balance;
          return (
            <div key={kind} className="min-w-0">
              <button type="button" className={`way ${kind}`} disabled={!trip || short || full} onClick={() => props.onSend(way)}>
                <span className="way-art" style={{ backgroundImage: `url(/art/vehicles/${vehicle.id}.svg)` }} />
                <span className="block px-2 pt-1.5 text-left font-semibold leading-tight">
                  {kind === "train" ? "Train" : vehicle.role === "private" ? "Jet" : "Plane"}, {trip && money(trip.cost)}
                </span>
                <span className="block px-2 pb-2 text-left text-[15px] leading-tight">
                  {full ? "All out" : trip && `${hours(trip.hours)}${isLate(order, trip.hours) ? ", late" : ""}`}
                </span>
              </button>
              <div className="flex items-center justify-between">
                <Turn label={`Previous ${kind}`} d="M7 1 2 6l5 5" onClick={() => props.onTurn(kind, -1)} />
                <span className="min-w-0 text-center text-[14px] leading-tight">
                  <span className="block truncate">{vehicle.name}</span>
                  <span className="block tabular-nums">{vehicle.speed} km/h</span>
                </span>
                <Turn label={`Next ${kind}`} d="M2 1l5 5-5 5" onClick={() => props.onTurn(kind, 1)} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Turn({ label, d, onClick }: { label: string; d: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="flex h-10 w-9 flex-none items-center justify-center hover:bg-ink/10">
      <svg viewBox="0 0 9 12" className="h-3" aria-hidden="true">
        <path d={d} fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    </button>
  );
}
