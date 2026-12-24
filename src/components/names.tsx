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
  "LiveKit": "livekit.svg",
  "MongoDB": "mongodb.svg",
  "Django": "django.svg",
  "Vercel": "vercel.svg",
  "arXiv": "arxiv.svg",
  "IEEE Transactions on Mobile Computing": "ieee.svg",
  "Proceedings of the ACM on Human-Computer Interaction": "acm.svg",
};

/** Logos too dark for the night, which turn white, and some that turn a little lighter. */
const dark = ["amazonaws.svg", "django.svg", "vercel.svg", "livekit.svg", "ieee.svg", "mqtt.svg"];
const deep = ["arxiv.svg", "postgresql.svg"];

/** A list of names, "Python, SQL", each after its logo if it has one. Names that all have logos stand apart without commas. A name never breaks from its logo. */
export function Names({ text }: { text: string }) {
  const names = text.split(", ");
  const apart = names.length > 1 && names.every((name) => logos[name]);
  return names.map((name, i) => (
    <Fragment key={name}>
      {i > 0 && (apart ? " " : ", ")}
      {logos[name] ? (
        <span className={apart ? styles.apart : undefined}>
          <span className={styles.logo}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/art/logos/${logos[name]}`} alt="" draggable={false} data-dark={dark.includes(logos[name]) || undefined} data-deep={deep.includes(logos[name]) || undefined} />
            {"\u2060"}
          </span>
          {name}
        </span>
      ) : (
        name
      )}
    </Fragment>
  ));
}
