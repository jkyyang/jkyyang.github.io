export interface Project {
  title: string;
  summary: string;
  detail: string;
  technologies: string;
  /** Where it was made or is used. The logo is a file in public/crests. */
  credit?: { text: string; logo: string };
  image: { src: string; width: number; height: number; alt: string };
  links: { label: string; url: string }[];
}

export const projects: Project[] = [
  {
    title: "VisNARN",
    summary: "A route planner for the North American rail network.",
    detail:
      "Type a start and a destination and it finds a route over real track, shows which railroads carry it, and offers alternatives with fewer interchanges or a shorter distance. The map at the top of this page is a small version of it.",
    technologies: "TypeScript, Node.js, PostgreSQL, Vercel",
    credit: { text: "Used at Procor (UTLX, Marmon Rail)", logo: "procor.svg" },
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
    credit: { text: "Developed at Everyday Design Studio, Simon Fraser University", logo: "sfu.webp" },
    image: {
      src: "/images/turnerbox.webp",
      width: 1218,
      height: 913,
      alt: "A bright red TurnerBox sitting on a plant pot among flowers and long grass",
    },
    links: [{ label: "Visit TurnerBox", url: "https://turnerbox.info" }],
  },
];
