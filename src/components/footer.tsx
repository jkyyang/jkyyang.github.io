import { aboutMe } from "@/data/aboutme";
import styles from "./footer.module.css";

/** What is kept, and for how long. The `notice` rule of the design check compares it with what src/components/visit.tsx sends. */
const RECORD = [
  ["Recorded", "Place, browser, languages, time, duration, source, game nickname"],
  ["For 30 days", "IP address, fingerprint"],
  ["Map data", "Natural Earth, US BTS"],
];

/** The last line of the page. "Privacy" opens a sheet that says what is recorded. It needs no script, and Escape or a press elsewhere closes it. */
export function Footer() {
  return (
    <div className={`page ${styles.foot}`}>
      <p>
        © {new Date().getFullYear()} {aboutMe.fullName}
      </p>
      <button type="button" popoverTarget="privacy">
        Privacy
      </button>
      <div id="privacy" popover="auto" role="dialog" aria-label="Privacy" className={styles.sheet}>
        <dl>
          {RECORD.map(([when, what]) => (
            <div key={when}>
              <dt>{when}</dt>
              <dd>{what}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
