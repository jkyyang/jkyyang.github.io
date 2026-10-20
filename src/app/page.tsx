import Image from "next/image";
import { ContactForm } from "@/components/contact-form";
import { RouteMap } from "@/components/route-map";
import { Timeline } from "@/components/timeline";
import { aboutMe } from "@/data/aboutme";
import { education } from "@/data/education";
import { experience } from "@/data/experience";
import { projects } from "@/data/portfolio";
import { publications } from "@/data/publication";

const nav = [
  { label: "Projects", href: "#projects" },
  { label: "Papers", href: "#papers" },
  { label: "Experience", href: "#experience" },
  { label: "Contact", href: "#contact" },
];

export default function Home() {
  return (
    <>
      <header className="flex flex-col overflow-hidden bg-sky text-white lg:min-h-svh">
        <nav className="page relative z-10 flex flex-wrap gap-x-6 pt-3 lg:justify-end" aria-label="Main">
          {nav.map((item) => (
            <a key={item.href} href={item.href} className="flex h-11 items-center font-semibold hover:underline hover:decoration-2 hover:underline-offset-8">
              {item.label}
            </a>
          ))}
        </nav>
        <RouteMap>
          <h1 className="text-[clamp(2.75rem,min(6vw,10svh),8rem)] font-semibold leading-none">{aboutMe.name}</h1>
          <p className="mt-[min(1.25rem,1.8svh)] text-[clamp(1.3125rem,min(2.2vw,3.1svh),3rem)] font-medium leading-snug">{aboutMe.intro}</p>
          <p className="mt-[min(1rem,1.5svh)] max-w-[60ch] text-[clamp(1rem,min(1.25vw,2.1svh),1.625rem)] leading-normal">{aboutMe.status}</p>
          <p className="mt-5 flex flex-wrap gap-0.5 font-semibold">
            {aboutMe.links.map((link) => (
              <a key={link.url} href={link.url} className="flex h-11 items-center bg-ink px-4 hover:bg-white hover:text-ink">
                {link.label}
              </a>
            ))}
          </p>
        </RouteMap>
      </header>

      <main>
        <div id="projects">
          <h2 className="sr-only">Projects</h2>
          {projects.map((project, i) => (
            <article key={project.title} className="grid lg:min-h-[min(44vw,820px)] lg:grid-cols-2">
              <div className={`relative ${i % 2 ? "lg:order-last" : ""}`}>
                <Image
                  {...project.image}
                  alt={project.image.alt}
                  className="h-auto w-full lg:absolute lg:inset-0 lg:h-full lg:object-cover lg:object-left"
                />
              </div>
              <div className="page flex flex-col justify-center py-10 lg:py-14">
                <h3 className="text-[clamp(2.25rem,4vw,4.5rem)] font-semibold leading-none">{project.title}</h3>
                <p className="mt-4 text-[clamp(1.25rem,1.8vw,2rem)] font-medium leading-snug">{project.summary}</p>
                <p className="mt-4 max-w-[62ch]">{project.detail}</p>
                <p className="mt-4 text-muted">{project.technologies}</p>
                {project.credit && (
                  <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 font-medium">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/crests/${project.credit.logo}`} alt="" className="h-10 w-auto" />
                    {project.credit.text}
                  </p>
                )}
                <p className="mt-7 flex flex-wrap gap-0.5 text-lg font-semibold text-white">
                  {project.links.map((link, i) => (
                    <a
                      key={link.url}
                      href={link.url}
                      className={`flex h-12 items-center px-6 ${i ? "bg-ink hover:bg-sky" : "bg-sky hover:bg-ink"}`}
                    >
                      {link.label}
                    </a>
                  ))}
                </p>
              </div>
            </article>
          ))}
        </div>

        <section id="papers" className="bg-land text-white lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,9fr)]">
          <h2 className="page pt-12 text-[clamp(1.875rem,3vw,3.25rem)] font-semibold leading-tight lg:pr-0 lg:pt-14">Papers</h2>
          <ol className="grid lg:grid-cols-3 lg:grid-rows-[auto_1fr]">
            {publications.map((paper) => (
              <li
                key={paper.url}
                className="relative border-white/30 lg:row-span-2 lg:grid lg:grid-rows-subgrid px-[clamp(20px,4vw,80px)] py-9 hover:bg-[#1f5d3e] max-lg:[&+li]:border-t lg:border-l lg:px-[clamp(24px,2.2vw,48px)] lg:py-16"
              >
                <p className="font-medium">
                  {paper.venue}, {paper.year}
                </p>
                <div className="mt-3">
                  <h3 className="text-balance text-[clamp(1.375rem,1.75vw,2.125rem)] font-semibold leading-[1.22]">
                    {/* The link covers the whole tile. */}
                    <a
                      href={paper.url}
                      className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:-outline-offset-8"
                    >
                      {/* Keeps "Long-form" on one line. */}
                      {paper.title.split(/(\S+-\S+)/).map((part, i) => (
                        <span key={i} className={i % 2 ? "whitespace-nowrap" : ""}>
                          {part}
                        </span>
                      ))}
                    </a>
                  </h3>
                  <p className="mt-4">{paper.summary}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <Timeline experience={experience} education={education} today={new Date().toISOString().slice(0, 10)} />
      </main>

      <footer id="contact" className="bg-sky text-white">
        <div className={`page py-14 lg:py-20 ${aboutMe.formUrl ? "grid gap-12 lg:grid-cols-2 lg:gap-20" : ""}`}>
          <div>
            <h2 className="text-[clamp(1.875rem,3vw,3.25rem)] font-semibold leading-tight">Get in touch</h2>
            <a
              href={`mailto:${aboutMe.email}`}
              className={`mt-3 inline-block py-2 font-semibold leading-none tracking-[-0.01em] decoration-[0.06em] underline-offset-[0.14em] hover:underline ${
                aboutMe.formUrl ? "text-[clamp(1.5rem,3.4vw,4.5rem)]" : "text-[7.6vw] lg:text-[clamp(1.5rem,7.9vw,13rem)]"
              }`}
            >
              {aboutMe.email}
            </a>
          </div>
          {aboutMe.formUrl && <ContactForm url={aboutMe.formUrl} />}
        </div>
        <p className="grid gap-0.5 text-[clamp(1.25rem,1.8vw,2rem)] font-semibold sm:grid-cols-3">
          {aboutMe.links.map((link) => (
            <a key={link.url} href={link.url} className="page flex h-16 items-center bg-ink hover:bg-white hover:text-ink lg:h-24">
              {link.label}
            </a>
          ))}
        </p>
        <p className="page py-5 text-base">
          © {new Date().getFullYear()} {aboutMe.fullName}. Map drawn from Natural Earth and the North American Rail Network, US Bureau
          of Transportation Statistics.
        </p>
      </footer>
    </>
  );
}
