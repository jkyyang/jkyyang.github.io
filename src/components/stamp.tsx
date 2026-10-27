"use client";

import { stampOf } from "@/lib/game";

/** A city's stamp. Shows nothing if the city has no drawing yet. */
export function Stamp({ city, className, alt = "" }: { city: string; className?: string; alt?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={stampOf(city)} alt={alt} className={className} onError={(event) => (event.currentTarget.style.display = "none")} />;
}
