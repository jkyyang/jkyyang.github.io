import { Fragment } from "react";
import { ContactForm } from "@/components/contact-form";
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
          <p className="mt-6 max-w-[20em] text-balance text-[clamp(min(6.1vw,1.625rem),2.4vw,2.75rem)] font-medium leading-tight">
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
            {aboutMe.facts.map(({ label, text }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
          <ul className={styles.links}>
            {aboutMe.links.map((link) => (
              <li key={link.url}>
                <a href={link.url}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/art/links/${link.icon}.svg`} alt="" />
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          </div>
          <div className={styles.scene} aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/art/vehicles/porter.svg" alt="" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/art/vehicles/cpkc.svg" alt="" />
          </div>
        </section>

        <Timeline experience={experience} education={education} today={new Date().toISOString().slice(0, 10)} />

        <Work />
      </main>

      {/* Sky above, land below, and our own trains going by. */}
      <footer id="contact" data-screen className={`${styles.section} flex flex-col bg-sky text-white`}>
        <div className="page grid flex-1 gap-10 pb-10 pt-8 max-lg:grid-rows-[auto_1fr] lg:grid-cols-2 lg:gap-20">
          <div className="flex flex-col items-start">
            <h2 className="text-[clamp(1.625rem,2.2vw,2.5rem)] font-semibold leading-tight">Contact</h2>
            <a href={`mailto:${aboutMe.email}`} className="mt-3 inline-block py-2 text-[clamp(1.25rem,2.2vw,2.5rem)] font-medium leading-none hover:text-ink">
              {aboutMe.email}
            </a>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/art/vehicles/aircanada.svg" alt="" loading="lazy" className={styles.plane} />
          </div>
          <ContactForm />
        </div>
        <div className={styles.trains} aria-hidden="true">
          <div>
            {["via", "cn", "brightline", "go"].map((id) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={id} src={`/art/vehicles/${id}.svg`} alt="" loading="lazy" />
            ))}
          </div>
        </div>
        <p className="page bg-land py-6 text-[15px]">
          © {new Date().getFullYear()} {aboutMe.fullName}. Map drawn from Natural Earth and the North American Rail Network, US Bureau
          of Transportation Statistics.
        </p>
      </footer>
    </div>
  );
}
