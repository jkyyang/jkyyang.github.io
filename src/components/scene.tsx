"use client";

import { useEffect, useState } from "react";
import type { Vehicle } from "@/data/vehicles";

/** The chosen vehicle from the side. When it is sent (`turn` goes up) it pulls out and the next one comes in. */
export function Scene({ vehicle, turn }: { vehicle: Vehicle; turn: number }) {
  const now = { vehicle, key: `${vehicle.id}${turn}` };
  const [leaving, setLeaving] = useState<typeof now | null>(null);
  const [shown, setShown] = useState(now);
  if (shown.key !== now.key) {
    setLeaving(shown);
    setShown(now);
  }
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setLeaving(null), 1000);
    return () => clearTimeout(timer);
  }, [leaving]);

  const flying = vehicle.kind === "plane";
  const layers = [
    { name: "far", on: true },
    { name: "near", on: !flying },
    { name: "track", on: !flying },
  ];
  return (
    <div className="scene relative z-10 h-[clamp(84px,13svh,190px)] flex-none overflow-hidden bg-[#cfe5f5]" aria-hidden="true">
      {layers.map(({ name, on }) => (
        <div
          key={name}
          className={`absolute inset-0 transition duration-1000 ease-in-out ${on ? "" : "translate-y-full"} ${
            flying && name === "far" ? "translate-y-[35%]" : ""
          }`}
        >
          <Layer name={name} />
        </div>
      ))}
      <div className={`absolute inset-0 transition-opacity duration-1000 ${flying ? "" : "opacity-0"}`}>
        <Layer name="clouds" />
      </div>
      {leaving && <Runner key={`${leaving.key}out`} vehicle={leaving.vehicle} className="leaves" />}
      <Runner key={now.key} vehicle={vehicle} className="arrives" />
    </div>
  );
}

function Layer({ name }: { name: string }) {
  // One tile is 8 times as wide as it is high. The extra width covers the part that has scrolled away.
  return (
    <div
      data-layer={name}
      className="absolute inset-y-0 left-0"
      style={{
        width: `calc(100vw + 8 * clamp(84px, 13svh, 190px))`,
        backgroundImage: `url(/art/scenery/${name}.svg)`,
        backgroundSize: "auto 100%",
        backgroundRepeat: "repeat-x",
        willChange: "transform",
      }}
    />
  );
}

function Runner({ vehicle, className }: { vehicle: Vehicle; className: string }) {
  const src = `/art/vehicles/${vehicle.id}.svg`;
  if (vehicle.kind === "plane") {
    return (
      <div className={`absolute inset-0 flex items-center justify-center ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className="floats h-[88%] w-auto max-w-none" />
      </div>
    );
  }
  // The drawing's rail line is at 109 of 130, the scenery's at 168 of 200.
  return (
    <div className={`absolute inset-x-0 top-[29.5%] flex h-[65%] justify-end pr-[3vw] ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="h-full w-auto max-w-none" />
    </div>
  );
}
