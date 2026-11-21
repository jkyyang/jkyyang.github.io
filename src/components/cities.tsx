import styles from "./cities.module.css";

/** The places in the résumé, in the order the train passes them. A visit starts at Toronto. */
const cities = ["toronto", "mississauga", "chengdu", "singapore", "vancouver", "hamilton"];

/** Skylines drifting by behind a train. The row stands twice, so it can start over unseen. */
export function Cities() {
  return (
    <div className={styles.cities} aria-hidden="true">
      <div>
        {[...cities, ...cities].map((city, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={`/art/skylines/${city}.svg`} alt="" draggable={false} />
        ))}
      </div>
    </div>
  );
}
