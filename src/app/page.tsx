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
            <a key={item.href} href={item.href} className="py-2 font-medium hover:underline">
              {item.label}
            </a>
          ))}
        </nav>
        <RouteMap>
          <h1 className="text-[clamp(2.75rem,min(6vw,11svh),8rem)] font-semibold leading-none">{aboutMe.name}</h1>
          <p className="mt-5 text-[clamp(1.375rem,min(2.2vw,3.8svh),3rem)] font-medium leading-snug">{aboutMe.intro}</p>
          <p className="mt-4 max-w-[60ch] text-[clamp(1.0625rem,min(1.25vw,2.3svh),1.625rem)] leading-normal">{aboutMe.status}</p>
          <p className="mt-2 flex flex-wrap gap-x-6 text-lg font-medium">
            {aboutMe.links.map((link) => (
              <a key={link.url} href={link.url} className="link py-2">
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
                <p className="mt-3 flex flex-wrap gap-x-6 font-medium text-sky">
                  {project.links.map((link) => (
                    <a key={link.url} href={link.url} className="link py-2">
                      {link.label}
                    </a>
                  ))}
                </p>
              </div>
            </article>
          ))}
        </div>

        <section id="papers" className="bg-livery py-14 lg:py-20">
          <div className="page">
            <h2 className="text-[clamp(1.875rem,3vw,3.25rem)] font-semibold leading-tight">Papers</h2>
            <ol className="mt-8 grid gap-x-10 gap-y-10 lg:grid-cols-3">
              {publications.map((paper) => (
                <li key={paper.url} className="border-t-2 border-ink pt-5">
                  <p className="font-medium">
                    {paper.venue}, {paper.year}
                  </p>
                  <h3 className="mt-2 text-2xl font-semibold leading-snug">
                    <a href={paper.url} className="hover:underline">
                      {paper.title}
                    </a>
                  </h3>
                  <p className="mt-3">{paper.summary}</p>
                  <p className="mt-3 text-base">
                    {paper.authors.map((author, i) => (
                      <span key={author}>
                        {i > 0 && ", "}
                        {author === "Jiaqi Yang" ? <b className="font-semibold">{author}</b> : author}
                      </span>
                    ))}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <div id="experience" className="page grid gap-x-10 gap-y-14 py-14 lg:py-20 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Timeline title="Experience" entries={experience} columns="md:grid-cols-3" />
          <Timeline title="Education" entries={education} columns="md:grid-cols-2" />
        </div>
      </main>

      <footer id="contact" className="overflow-hidden bg-sky py-14 text-white">
        <div className="page">
          <div className={aboutMe.formUrl ? "grid gap-12 lg:grid-cols-2 lg:gap-20" : ""}>
            <div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/art/plane.svg" alt="" className="mb-6 ml-auto w-full max-w-[560px]" />
              <h2 className="text-xl font-medium">Get in touch</h2>
              <a
                href={`mailto:${aboutMe.email}`}
                className={`link mt-2 inline-block font-semibold leading-tight ${
                  aboutMe.formUrl ? "text-[clamp(1.5rem,6vw,2.5rem)]" : "text-[clamp(1.5rem,6vw,3.25rem)]"
                }`}
              >
                {aboutMe.email}
              </a>
            </div>
            {aboutMe.formUrl && <ContactForm url={aboutMe.formUrl} />}
          </div>
          <p className="mt-10 text-base">
            © {new Date().getFullYear()} {aboutMe.fullName}. Rail map drawn from the North American Rail Network, US
            Bureau of Transportation Statistics.
          </p>
        </div>
      </footer>
    </>
  );
}
