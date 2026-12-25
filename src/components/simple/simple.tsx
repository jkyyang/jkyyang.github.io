import { Cities } from "@/components/cities";
import { Footer } from "@/components/footer";
import { Timeline } from "@/components/timeline";
import { Visit } from "@/components/visit";
import { aboutMe } from "@/data/aboutme";
import { education } from "@/data/education";
import { experience } from "@/data/experience";
import { projects } from "@/data/portfolio";
import { publications } from "@/data/publication";
import { Bar } from "./bar";
import { Look } from "./look";
import { Reel } from "./reel";
import { Skills } from "./skills";
import { Write } from "./write";
import styles from "./simple.module.css";

const Links = () => (
  <ul className={styles.links}>
    {aboutMe.links.map(({ label, url }) => (
      <li key={url}>
        <a href={url}>{label}</a>
      </li>
    ))}
  </ul>
);

/** The second mode: words, one line that shows the way, and the skylines. */
export function Simple() {
  return (
    <div data-simple className={styles.simple}>
      <Visit />
      <Bar />
      <main>
        <section id="about" className={styles.about}>
          <Look />
          <div className="page">
            <h1>{aboutMe.name}</h1>
            <a href="#contact" className={styles.seeking}>
              <strong>{aboutMe.seeking.what}</strong>
              <span>{aboutMe.seeking.detail}</span>
            </a>
            <Skills />
            <Links />
          </div>
          <Cities />
        </section>
        <Timeline experience={experience} education={education} today={new Date().toISOString().slice(0, 10)} />
        <Reel id="projects" title="Projects" items={projects} />
        <Reel id="papers" title="Publications" items={publications} />
      </main>
      <footer id="contact" className={styles.contact}>
        <div className="page">
          <h2>Write to me</h2>
          <Write />
        </div>
        <Cities />
        <Footer />
      </footer>
    </div>
  );
}
