import type { CSSProperties } from "react";
import { CARGO, type Cargo } from "@/lib/game";

/** CSS variables for a style, as `--row: 3`. */
export const vars = (values: Record<`--${string}`, string | number>) => values as CSSProperties;

export const CargoIcon = ({ name }: { name: Cargo }) => <i className="cargo" style={vars({ "--row": CARGO.indexOf(name) })} />;
