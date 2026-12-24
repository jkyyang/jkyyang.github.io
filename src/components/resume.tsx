import { Fragment } from "react";
import { Contact } from "@/components/contact";
import { Fields } from "@/components/fields";
import { Scene } from "@/components/scene";
import { Line } from "@/components/line";
import { Night } from "@/components/night";
import { Timeline } from "@/components/timeline";
import { Visit } from "@/components/visit";
import { Work } from "@/components/work";
import { aboutMe } from "@/data/aboutme";
import { education } from "@/data/education";
import { experience } from "@/data/experience";
import styles from "./resume.module.css";

export function Resume() {
  return (
    <div className={`${styles.resume} bg-paper`}>
      <Visit />
      <Line />

      <main>
        <section id="about" data-screen className={`${styles.section} ${styles.about}`}>
          <div className={`page ${styles.words}`}>
            <h1 data-word>
              {aboutMe.name}
              <span className={styles.hello} aria-hidden="true">
                <span>👋</span>😄✌️
              </span>
            </h1>
            <a href="#contact" className={styles.sign}>
              <span data-word="92">
                <strong>{aboutMe.seeking.what}</strong>
                <br />
                {aboutMe.seeking.detail}
              </span>
              <i>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 12H20M13 5L20 12L13 19" />
                </svg>
              </i>
            </a>
            <p className={styles.slogan} data-word>
              {aboutMe.slogan.map((clause, i) => (
                <Fragment key={i}>
                  {i > 0 && " "}
                  <span className="inline-block">{clause}</span>
                </Fragment>
              ))}
            </p>
            <Fields />
            <div className={styles.foot}>
              <ul className={styles.links}>
                {aboutMe.links.map((link) => (
                  <li key={link.url}>
                    <a href={link.url} data-word>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/art/links/${link.icon}.svg`} alt="" data-dark />
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
              <p>{aboutMe.place}</p>
            </div>
          </div>
          <Scene />
          <Night />
        </section>

        <Timeline experience={experience} education={education} today={new Date().toISOString().slice(0, 10)} />

        <Work />
      </main>

      {/* Sky above, land below. */}
      <footer id="contact" data-screen className={`${styles.section} isolate flex flex-col bg-sky text-white`}>
        <Contact />
        <p className="page bg-land pb-3 pt-1 text-sm">
          © {new Date().getFullYear()} {aboutMe.fullName}. Map: Natural Earth, US BTS. Visits are recorded: place, browser, languages, time, duration, source, game nickname, and for 30 days IP address
          and fingerprint.
        </p>
      </footer>
    </div>
  );
}
