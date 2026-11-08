export interface Project {
  title: string;
  summary: string;
  detail: string;
  technologies: string;
  /** Where it was made or is used. The logo is a file in public/crests. */
  credit?: { logo: string; lines: { text: string; person?: { name: string; url: string } }[] };
  image: { src: string; width: number; height: number; alt: string };
  links: { label: string; url: string }[];
}

export const projects: Project[] = [
  {
    title: "VisNARN",
    summary: "A route planner for the North American rail network.",
    detail:
      "Type a start and a destination and it finds a route over real track, shows which railroads carry it, and offers alternatives with fewer interchanges or a shorter distance. The game at the top of this page runs on the same tracks.",
    technologies: "TypeScript, Node.js, PostgreSQL, Vercel",
    credit: {
      logo: "procor.svg",
      lines: [
        { text: "Used at Procor (UTLX, Marmon Rail)" },
        { text: "Internship manager:", person: { name: "Michael Whang", url: "https://www.linkedin.com/in/mwhang/" } },
      ],
    },
    image: {
      src: "/images/visnarn.webp",
      width: 1350,
      height: 780,
      alt: "VisNARN at night: a yellow 743 km route from Taylor, Texas to North Little Rock, Arkansas",
    },
    links: [
      { label: "Open the planner", url: "https://visnarn.vercel.app" },
      { label: "Code", url: "https://github.com/jkyyang/VisNarn" },
    ],
  },
  {
    title: "TurnerBox",
    summary: "A camera box that watches a garden, designed for bees as well as people.",
    detail:
      "I worked on the camera firmware, the server and the dashboard, and cut the time to update a box's settings from 8 hours to 2 minutes.",
    technologies: "ESP32-CAM, MQTT, Django, React, AWS",
    credit: {
      logo: "sfu.webp",
      lines: [
        { text: "Developed at Everyday Design Studio" },
        { text: "Simon Fraser University, Surrey, BC" },
        { text: "Advisor:", person: { name: "Ron Wakkary", url: "https://www.sfu.ca/siat/people/research-faculty/ron-wakkary.html" } },
      ],
    },
    image: {
      src: "/images/turnerbox.webp",
      width: 1218,
      height: 913,
      alt: "A bright red TurnerBox sitting on a plant pot among flowers and long grass",
    },
    links: [{ label: "Visit TurnerBox", url: "https://turnerbox.info" }],
  },
];
