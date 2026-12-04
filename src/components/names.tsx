import { Fragment } from "react";
import styles from "./names.module.css";

/** Names that have a logo in public/art/logos. The logos are from Simple Icons (CC0), each in its brand's colour. */
const logos: Record<string, string> = {
  "TypeScript": "typescript",
  "Python": "python",
  "Java": "openjdk",
  "C++": "cplusplus",
  "Go": "go",
  "React": "react",
  "Next.js": "nextdotjs",
  "Node.js": "nodedotjs",
  "PostgreSQL": "postgresql",
  "Spark": "apachespark",
  "Databricks": "databricks",
  "Snowflake": "snowflake",
  "PyTorch": "pytorch",
  "CUDA": "nvidia",
  "Azure": "microsoftazure",
  "AWS": "amazonaws",
  "AWS IoT": "amazonaws",
  "Docker": "docker",
  "Kubernetes": "kubernetes",
  "Terraform": "terraform",
  "CI/CD": "githubactions",
  "ESP32": "espressif",
  "ESP32-CAM": "espressif",
  "MQTT": "mqtt",
  "Django": "django",
  "Vercel": "vercel",
  "arXiv": "arxiv",
  "IEEE Transactions on Mobile Computing": "ieee",
  "Proceedings of the ACM on Human-Computer Interaction": "acm",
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
            <img src={`/art/logos/${logos[name]}.svg`} alt="" draggable={false} />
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
