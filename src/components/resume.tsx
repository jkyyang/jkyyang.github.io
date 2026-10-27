import Image from "next/image";
import { ContactForm } from "@/components/contact-form";
import { Timeline } from "@/components/timeline";
import { aboutMe } from "@/data/aboutme";
import { education } from "@/data/education";
import { experience } from "@/data/experience";
import { projects } from "@/data/portfolio";
import { publications } from "@/data/publication";
import styles from "./resume.module.css";

const nav = [
  { label: "Experience", href: "#experience" },
  { label: "Papers", href: "#papers" },
  { label: "Projects", href: "#projects" },
  { label: "Contact", href: "#contact" },
];

/** The résumé. On a wide screen each section fills what the bar leaves of the window. */
export function Resume() {
  return (
    <div className={`${styles.resume} bg-white`}>
      <nav className={`${styles.bar} bg-ink font-medium text-white`} aria-label="Résumé">
        <a href="#about" className="font-semibold sm:mr-auto">
          Jack<span className="max-sm:sr-only">&nbsp;Yang</span>
        </a>
        {nav.map((item) => (
          <a key={item.href} href={item.href}>
            {item.label}
          </a>
        ))}
        <a href="#game" className="bg-sky font-semibold">
          Game
        </a>
      </nav>

      <main>
        <section id="about" className={`${styles.screen} ${styles.about}`}>
          <h1>{aboutMe.name}</h1>
          <div className={styles.words}>
            <p className={styles.intro}>{aboutMe.intro}</p>
            <p className={styles.status}>{aboutMe.status}</p>
          </div>
          {/* The links are stations. The line they stand on runs down into the timeline. */}
          <div className={styles.line}>
            <ul>
              {aboutMe.links.map((link) => (
                <li key={link.url}>
                  <a href={link.url}>{link.label}</a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <Timeline experience={experience} education={education} today={new Date().toISOString().slice(0, 10)} />

        <section id="papers" className={`${styles.screen} ${styles.papers} bg-land text-white`}>
          <h2>Papers</h2>
          <ol>
            {publications.map((paper) => (
              <li key={paper.url}>
                <p className={styles.year}>{paper.year}</p>
                <h3>
                  {/* The link covers the whole row. */}
                  <a href={paper.url}>{unbroken(paper.title)}</a>
                </h3>
                <div>
                  <p className="font-semibold">{paper.venue}</p>
                  <p>{paper.summary}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="projects" className={`${styles.screen} ${styles.projects}`}>
          <h2 className="sr-only">Projects</h2>
          {projects.map(({ title, summary, detail, technologies, credit, image, links }) => (
            <article key={title}>
              <div className={styles.picture}>
                <Image {...image} alt={image.alt} />
              </div>
              <div className={styles.text}>
                <h3>{title}</h3>
                <p className={styles.summary}>{summary}</p>
                <p>{detail}</p>
                <p className="text-muted">{technologies}</p>
              </div>
              {credit && (
                <div className={styles.credit}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/crests/${credit.logo}`} alt="" />
                  <div>
                    <p>{credit.text}</p>
                    {credit.person && (
                      <p>
                        Internship manager:{" "}
                        {credit.person.url ? <a href={credit.person.url}>{credit.person.name}</a> : credit.person.name}
                      </p>
                    )}
                  </div>
                </div>
              )}
              <p className={styles.links}>
                {links.map((link, i) => (
                  <a key={link.url} href={link.url} className={i ? "bg-ink hover:bg-sky" : "bg-sky hover:bg-ink"}>
                    {link.label}
                  </a>
                ))}
              </p>
            </article>
          ))}
        </section>
      </main>

      <footer id="contact" className={`${styles.screen} ${styles.contact} bg-sky text-white`}>
        <div className={aboutMe.formUrl ? styles.withForm : styles.alone}>
          <div>
            <h2>Get in touch</h2>
            <a href={`mailto:${aboutMe.email}`}>{aboutMe.email}</a>
          </div>
          {aboutMe.formUrl && <ContactForm url={aboutMe.formUrl} />}
        </div>
        <p className={styles.tiles}>
          {aboutMe.links.map((link) => (
            <a key={link.url} href={link.url} className="bg-ink hover:bg-white hover:text-ink">
              {link.label}
            </a>
          ))}
        </p>
        <p className={styles.credits}>
          © {new Date().getFullYear()} {aboutMe.fullName}. Map drawn from Natural Earth and the North American Rail Network, US Bureau
          of Transportation Statistics.
        </p>
      </footer>
    </div>
  );
}

/** Keeps words such as "Long-form" on one line. */
function unbroken(title: string) {
  return title.split(/(\S+-\S+)/).map((part, i) => (
    <span key={i} className={i % 2 ? "whitespace-nowrap" : ""}>
      {part}
    </span>
  ));
}
