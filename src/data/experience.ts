/** Every job and degree shows the same lines in the same order: title, team, place, city, dates, person, keywords. */
export interface Entry {
  /** The dates as printed. */
  dates: string;
  /** The same dates for the diagram, "2026-01" or "2019". A year alone is drawn at the middle of that year. */
  runs: { start: string; end: string }[];
  title: string;
  /** The team or lab. */
  team?: { name: string; url?: string };
  /** The company or school. */
  place: string;
  url?: string;
  /** Keywords. A company shows its field, a school shows the projects. Both show the tasks. */
  keywords: { label: "Field" | "Project" | "Tasks"; words: string[] }[];
  /** Where it is, if known. */
  city?: string;
  /** The name on the diagram. */
  short: string;
  advisor?: { name: string; url: string };
  manager?: { name: string; url: string };
  /** File name in public/crests. */
  crest: string;
  /** The logo is a line of text, so it needs more width than a crest. */
  wideCrest?: boolean;
}

export const experience: Entry[] = [
  {
    dates: "Jan 2026 – Dec 2026",
    runs: [{ start: "2026-01", end: "2026-12" }],
    title: "Data Engineer Intern",
    team: { name: "Data Service Team" },
    place: "Procor (UTLX, Marmon Rail)",
    crest: "procor.svg",
    short: "Procor",
    manager: { name: "Michael Whang", url: "https://www.linkedin.com/in/mwhang/" },
    wideCrest: true,
    keywords: [
      { label: "Field", words: ["Rail tank car leasing", "Railcar repair"] },
      { label: "Tasks", words: ["Data pipelines", "Database migration", "Internal web tools", "AI automation"] },
    ],
  },
  {
    dates: "Jun – Sep 2023, Sep 2024 – Jan 2025",
    runs: [
      { start: "2023-06", end: "2023-09" },
      { start: "2024-09", end: "2025-01" },
    ],
    title: "Full-Stack, Cloud and IoT Developer Intern",
    team: { name: "Everyday Design Studio", url: "http://eds.siat.sfu.ca/" },
    place: "Simon Fraser University",
    crest: "sfu.webp",
    advisor: { name: "Ron Wakkary", url: "https://www.sfu.ca/siat/people/research-faculty/ron-wakkary.html" },
    city: "Surrey, BC, Canada",
    short: "SFU",
    keywords: [
      { label: "Project", words: ["TurnerBox", "Wildlife cameras", "Design for bees"] },
      { label: "Tasks", words: ["Camera firmware", "Django API", "React dashboard", "AWS deployment"] },
    ],
  },
  {
    dates: "Sep 2023 – May 2024",
    runs: [{ start: "2023-09", end: "2024-05" }],
    title: "Research Intern, Computer Vision",
    place: "National University of Singapore Research Institute",
    crest: "nus.webp",
    short: "NUS",
    keywords: [
      { label: "Project", words: ["3D Gaussian Splatting", "Real-time rendering"] },
      { label: "Tasks", words: ["Model training", "Depth preprocessing", "Point-cloud filtering", "Batch evaluation"] },
    ],
  },
];
