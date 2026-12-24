import type { CSSProperties } from "react";
import { CARGO, type Cargo, type Order } from "@/lib/game";
import type { Round } from "@/lib/round";

/** CSS variables for a style, as `--row: 3`. */
export const vars = (values: Record<`--${string}`, string | number>) => values as CSSProperties;

export const CargoIcon = ({ name }: { name: Cargo }) => <i className="cargo" style={vars({ "--row": CARGO.indexOf(name) })} />;

/** The hours an order still has, red once none of its vehicles can make them. */
export function Hours({ round, order }: { round: Round; order: Order }) {
  const { hours, lost } = round.timeOf(order);
  return <span className={lost ? "hours bad" : "hours"}>{hours} h</span>;
}
