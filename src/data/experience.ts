export interface Entry {
  dates: string;
  title: string;
  place: string;
  url?: string;
  detail?: string;
  /** File name in public/crests. */
  crest?: string;
  /** The logo is a line of text, so it needs more width than a crest. */
  wideCrest?: boolean;
}

export const experience: Entry[] = [
  {
    dates: "Jan 2026 – Dec 2026",
    title: "Data Engineer Intern",
    place: "Procor (UTLX, Marmon Rail)",
    crest: "procor.svg",
    wideCrest: true,
    detail: "Data pipelines, internal web tools and AI automation in Python, TypeScript, SQL and Azure.",
  },
  {
    dates: "Jun – Sep 2023, Sep 2024 – Jan 2025",
    title: "Full-Stack, Cloud and IoT Developer Intern",
    place: "Everyday Design Studio, Simon Fraser University",
    url: "http://eds.siat.sfu.ca/",
    crest: "sfu.webp",
    detail: "Worked on TurnerBox. Advisor: Ron Wakkary",
  },
  {
    dates: "Sep 2023 – May 2024",
    title: "Research Intern, Computer Vision",
    place: "National University of Singapore Research Institute",
    crest: "nus.webp",
    detail: "Trained 3D Gaussian Splatting models and built the Python tools around them.",
  },
];
