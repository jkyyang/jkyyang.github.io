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
        <section id="about" data-screen className={`${styles.section} page flex flex-col justify-center py-14`}>
          <h1 className="text-[clamp(2.25rem,3.4vw,4rem)] font-semibold leading-none">{aboutMe.name}</h1>
          <p className="mt-6 max-w-[34em] text-[clamp(1.25rem,1.6vw,1.875rem)] font-medium leading-snug">{aboutMe.intro}</p>
          <p className="mt-5 max-w-[62ch] leading-relaxed text-muted">{aboutMe.status}</p>
          <p className="mt-9 flex flex-wrap gap-0.5 font-semibold text-white">
            {aboutMe.links.map((link) => (
              <a key={link.url} href={link.url} className="flex h-11 items-center bg-ink px-5 hover:bg-sky">
                {link.label}
              </a>
            ))}
          </p>
        </section>

        <Timeline experience={experience} education={education} today={new Date().toISOString().slice(0, 10)} />

        <section id="papers" data-screen className={`${styles.section} flex flex-col justify-center bg-land py-14 text-white`}>
          <h2 className="page text-[clamp(1.625rem,2.2vw,2.5rem)] font-semibold leading-tight">Papers</h2>
          <ol className="grid gap-y-10 px-[clamp(20px,4vw,80px)] pt-9 lg:grid-cols-3 lg:gap-x-[5vw]">
            {publications.map((paper) => (
              <li key={paper.url}>
                <p className="opacity-90">
                  {paper.venue}, {paper.year}
                </p>
                <h3 className="mt-2 text-balance text-[clamp(1.1875rem,1.35vw,1.5rem)] font-semibold leading-snug">
                  <a href={paper.url} className="block py-1 hover:text-[#cfe5f5]">
                    {unbroken(paper.title)}
                  </a>
                </h3>
                <p className="mt-2">{paper.summary}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* The picture changes sides from one project to the next. */}
        <section id="projects" className={styles.anchor}>
          <h2 className="sr-only">Projects</h2>
          {projects.map(({ title, summary, detail, technologies, credit, image, links }, i) => (
            <article key={title} data-screen className={`${styles.section} grid max-lg:grid-rows-[auto_1fr] ${i % 2 ? "lg:grid-cols-[5fr_7fr]" : "lg:grid-cols-[7fr_5fr]"}`}>
              <div className={`relative ${i % 2 ? "lg:order-last" : ""}`}>
                <Image {...image} alt={image.alt} className="h-auto w-full lg:absolute lg:inset-0 lg:h-full lg:object-cover lg:object-left" />
              </div>
              <div className="page flex flex-col justify-center py-12 lg:py-16">
                <h3 className="text-[clamp(1.75rem,2.4vw,2.75rem)] font-semibold leading-none">{title}</h3>
                <p className="mt-4 text-[clamp(1.125rem,1.3vw,1.5rem)] font-medium leading-snug">{summary}</p>
                <p className="mt-4 max-w-[56ch]">{detail}</p>
                <p className="mt-4 text-muted">{technologies}</p>
                {credit && (
                  <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/crests/${credit.logo}`} alt="" className="h-9 w-auto" />
                    <div>
                      <p>{credit.text}</p>
                      {credit.person && (
                        <p>
                          Internship manager:{" "}
                          {credit.person.url ? (
                            <a href={credit.person.url} className="-my-2 inline-block py-2 font-semibold text-sky hover:text-ink">
                              {credit.person.name}
                            </a>
                          ) : (
                            credit.person.name
                          )}
                        </p>
                      )}
                    </div>
                  </div>
                )}
                <p className="mt-8 flex flex-wrap gap-0.5 font-semibold text-white">
                  {links.map((link, i) => (
                    <a key={link.url} href={link.url} className={`flex h-11 items-center px-5 ${i ? "bg-ink hover:bg-sky" : "bg-sky hover:bg-ink"}`}>
                      {link.label}
                    </a>
                  ))}
                </p>
              </div>
            </article>
          ))}
        </section>
      </main>

      <footer id="contact" data-screen className={`${styles.anchor} bg-sky text-white`}>
        <div className={`page py-16 lg:py-24 ${aboutMe.formUrl ? "grid gap-12 lg:grid-cols-2 lg:gap-20" : ""}`}>
          <div>
            <h2 className="text-[clamp(1.625rem,2.2vw,2.5rem)] font-semibold leading-tight">Get in touch</h2>
            <a href={`mailto:${aboutMe.email}`} className="mt-3 inline-block py-2 text-[clamp(1.25rem,2.2vw,2.5rem)] font-medium leading-none hover:text-ink">
              {aboutMe.email}
            </a>
          </div>
          {aboutMe.formUrl && <ContactForm url={aboutMe.formUrl} />}
        </div>
        <p className="page pb-6 text-[15px]">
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
