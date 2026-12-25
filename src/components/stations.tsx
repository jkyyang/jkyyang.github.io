import type { Ref } from "react";
import { skylines } from "@/data/skylines";
import { PLACES } from "./letters";
import styles from "./stations.module.css";

/** The city in view on a small board, and the ten cities as stations along the land. Which one shows is up to scene.tsx. */
export function Stations({ board, stops }: { board: Ref<HTMLParagraphElement>; stops: Ref<HTMLFieldSetElement> }) {
  return (
    <div className={styles.stations} data-stations>
      <p ref={board} className={styles.board} aria-hidden="true">
        {Array.from({ length: PLACES }, (_, n) => (
          <span key={n} data-empty={skylines[0].name[n] ? undefined : ""} suppressHydrationWarning>
            {skylines[0].name[n]?.toUpperCase()}
          </span>
        ))}
      </p>
      <fieldset ref={stops} className={styles.stops}>
        <legend className="sr-only">City</legend>
        {skylines.map(({ name }, n) => (
          <input key={name} type="radio" name="city" value={n} defaultChecked={n === 0} aria-label={name} title={name} autoComplete="off" />
        ))}
      </fieldset>
    </div>
  );
}
