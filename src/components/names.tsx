import { Fragment } from "react";
import styles from "./names.module.css";

/** Names that have a logo in public/art/logos, from Simple Icons (CC0), each in the brand's colour. */
const logos: Record<string, string> = {
  "TypeScript": "typescript.svg",
  "React": "react.svg",
  "Node.js": "nodedotjs.svg",
  "PostgreSQL": "postgresql.svg",
  "AWS": "amazonaws.svg",
  "ESP32-CAM": "espressif.svg",
  "MQTT": "mqtt.svg",
  "Django": "django.svg",
  "Vercel": "vercel.svg",
  "arXiv": "arxiv.svg",
  "IEEE Transactions on Mobile Computing": "ieee.svg",
  "Proceedings of the ACM on Human-Computer Interaction": "acm.svg",
};

/** A list of names, "Python, SQL", each after its logo if it has one. A name never breaks from its logo. */
export function Names({ text }: { text: string }) {
  const names = text.split(", ");
  return names.map((name, i) => (
    <Fragment key={name}>
      {i > 0 && ", "}
      {logos[name] ? (
        <>
          <span className={styles.logo}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/art/logos/${logos[name]}`} alt="" draggable={false} />
            {"\u2060"}
          </span>
          {name}
        </>
      ) : (
        name
      )}
    </Fragment>
  ));
}
