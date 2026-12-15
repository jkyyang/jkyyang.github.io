import { Fragment } from "react";
import { Contact } from "@/components/contact";
import { Discord } from "@/components/discord";
import { Scene } from "@/components/scene";
import { Line } from "@/components/line";
import { Timeline } from "@/components/timeline";
import { Work } from "@/components/work";
import { aboutMe } from "@/data/aboutme";
import { education } from "@/data/education";
import { experience } from "@/data/experience";
import styles from "./resume.module.css";

export function Resume() {
  return (
    <div className={`${styles.resume} bg-white`}>
      <Line />

      <main>
        <section id="about" data-screen className={`${styles.section} ${styles.about}`}>
          <div className="page flex flex-col justify-center py-12">
          <h1 className="text-[clamp(2.25rem,3.4vw,4rem)] font-semibold leading-none">
            {aboutMe.name}
            <span className={styles.hello} aria-hidden="true">
              <span>👋</span>😄✌️
            </span>
          </h1>
          <p className="mt-6 max-w-[24em] text-balance text-[clamp(min(6.1vw,1.625rem),2.4vw,2.75rem)] font-medium leading-tight">
            {aboutMe.slogan.map((clause, i) => (
              <Fragment key={i}>
                {i > 0 && " "}
                <span className="inline-block">
                  {clause.map(({ text, style }: { text: string; style?: string }) => (
                    <span key={text} className={style}>
                      {text}
                    </span>
                  ))}
                </span>
              </Fragment>
            ))}
          </p>
          <dl className={styles.facts}>
            {aboutMe.facts.map(({ label, text, style }: { label: string; text: string; style?: string }) => (
              <div key={label}>
                <dt className={style}>{label}</dt>
                <dd>{text}</dd>
              </div>
            ))}
            <div className={styles.games}>
              <dt>Off duty</dt>
              {aboutMe.offDuty.map(({ name, logo, url, short }: { name: string; logo?: string; url?: string; short?: string }) => (
                <dd key={name}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {logo && <img src={logo} alt={name} />}
                  {short && <span aria-hidden="true">{short}</span>}
                  {url && <a href={url}>{name}</a>}
                </dd>
              ))}
            </div>
          </dl>
          <ul className={styles.links}>
            <li className={styles.sign}>
              <a href="#contact">
                <span>
                  <strong>{aboutMe.seeking.what}</strong>
                  <br />
                  {aboutMe.seeking.detail}
                </span>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 12H20M13 5L20 12L13 19" />
                </svg>
              </a>
            </li>
            {aboutMe.links.map((link) => (
              <li key={link.url}>
                <a href={link.url}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/art/links/${link.icon}.svg`} alt="" />
                  {link.label}
                </a>
              </li>
            ))}
            <li>
              <Discord name={aboutMe.discord} />
            </li>
          </ul>
          </div>
          <Scene />
        </section>

        <Timeline experience={experience} education={education} today={new Date().toISOString().slice(0, 10)} />

        <Work />
      </main>

      {/* Sky above, land below. */}
      <footer id="contact" data-screen className={`${styles.section} isolate flex flex-col bg-sky text-white`}>
        <Contact />
        <p className="page bg-land pb-3 pt-1 text-[15px]">
          © {new Date().getFullYear()} {aboutMe.fullName}. Map drawn from Natural Earth and the North American Rail Network, US Bureau
          of Transportation Statistics.
        </p>
      </footer>
    </div>
  );
}
