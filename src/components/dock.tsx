"use client";

import type { PointerEvent } from "react";
import type { Vehicle } from "@/data/vehicles";
import { fleet } from "@/lib/game";

/** The fleet: trains on the left, planes on the right. Each row scrolls sideways. */
export function Dock(props: {
  held: Vehicle | null;
  /** Moves a little until the first vehicle is sent, to show that these can be picked up. */
  nudge: boolean;
  /** The line under a vehicle's name. */
  note: (vehicle: Vehicle) => string;
  onPress: (event: PointerEvent, vehicle: Vehicle) => void;
  onPick: (vehicle: Vehicle) => void;
}) {
  return (
    <div className="dock" data-drag>
      {(["train", "plane"] as const).map((kind) => (
        <div key={kind} className="dock-row" role="group" aria-label={kind === "train" ? "Trains" : "Planes"}>
          {fleet[kind].map((vehicle, i) => (
            <button
              key={vehicle.id}
              type="button"
              className={`vehicle ${props.nudge && i === 0 ? "nudge" : ""}`}
              aria-pressed={props.held?.id === vehicle.id}
              onPointerDown={(event) => props.onPress(event, vehicle)}
              onClick={() => props.onPick(vehicle)}
            >
              <Side vehicle={vehicle} />
              <span className="block truncate font-medium">{vehicle.name}</span>
              <span className="block truncate opacity-75">{props.note(vehicle)}</span>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

/** A vehicle from the side. A train shows its front end. */
export function Side({ vehicle }: { vehicle: Vehicle }) {
  return <span className={`side ${vehicle.kind}`} style={{ backgroundImage: `url(/art/vehicles/${vehicle.id}.svg)` }} />;
}
