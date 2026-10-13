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
      <header className="overflow-hidden bg-sky text-white">
        <nav className="page flex flex-wrap gap-x-6 pt-4 lg:justify-end" aria-label="Main">
          {nav.map((item) => (
            <a key={item.href} href={item.href} className="py-2.5 font-medium hover:underline">
              {item.label}
            </a>
          ))}
        </nav>
        <div className="page grid items-center gap-10 pb-14 pt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-16 lg:pt-2">
          <div>
            <h1 className="text-5xl font-semibold leading-none sm:text-6xl">{aboutMe.name}</h1>
            <p className="mt-6 max-w-[26ch] text-2xl font-medium leading-snug sm:text-[28px]">{aboutMe.intro}</p>
            <p className="mt-6 max-w-[52ch] text-lg">{aboutMe.status}</p>
            <p className="mt-6 flex flex-wrap gap-x-6 text-lg font-medium">
              {aboutMe.links.map((link) => (
                <a key={link.url} href={link.url} className="link py-2">
                  {link.label}
                </a>
              ))}
            </p>
          </div>
          <RouteMap />
        </div>
        <div className="flex h-[88px] justify-end sm:h-[120px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/art/train.svg" alt="" className="train h-full w-auto max-w-none" />
        </div>
      </header>

      <main>
        <div id="projects" className="page flex flex-col gap-16 py-16 lg:gap-24 lg:py-24">
          <h2 className="sr-only">Projects</h2>
          {projects.map((project, i) => (
            <article key={project.title} className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
              <Image
                {...project.image}
                alt={project.image.alt}
                className={`h-auto w-full lg:col-span-7 ${i % 2 ? "lg:order-last" : ""}`}
              />
              <div className="lg:col-span-5">
                <h3 className="text-4xl font-semibold leading-tight">{project.title}</h3>
                <p className="mt-3 text-xl font-medium leading-snug">{project.summary}</p>
                <p className="mt-4">{project.detail}</p>
                <p className="mt-4 text-muted">{project.technologies}</p>
                <p className="mt-4 flex flex-wrap gap-x-6 font-medium text-sky">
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

        <section id="papers" className="bg-livery py-16 lg:py-24">
          <div className="page">
            <h2 className="text-3xl font-semibold">Papers</h2>
            <ol className="mt-8">
              {publications.map((paper) => (
                <li
                  key={paper.url}
                  className="grid gap-x-12 gap-y-3 border-t border-ink/30 py-7 lg:grid-cols-12"
                >
                  <div className="lg:col-span-7">
                    <h3 className="text-xl font-semibold leading-snug sm:text-2xl">
                      <a href={paper.url} className="hover:underline">
                        {paper.title}
                      </a>
                    </h3>
                    <p className="mt-2">
                      {paper.venue}, {paper.year}
                    </p>
                  </div>
                  <div className="lg:col-span-5">
                    <p>{paper.summary}</p>
                    <p className="mt-2 text-base">
                      {paper.authors.map((author, i) => (
                        <span key={author}>
                          {i > 0 && ", "}
                          {author === "Jiaqi Yang" ? <b className="font-semibold">{author}</b> : author}
                        </span>
                      ))}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <div id="experience" className="page grid gap-14 py-16 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-20 lg:py-24">
          <Timeline title="Experience" entries={experience} />
          <Timeline title="Education" entries={education} />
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
