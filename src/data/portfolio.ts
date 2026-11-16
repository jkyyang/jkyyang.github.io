import type { Item } from "./item";

export const projects: Item[] = [
  {
    when: "2023 – 2025",
    title: "TurnerBox, a camera box that watches a garden",
    image: { src: "/images/turnerbox.webp", alt: "A bright red TurnerBox sitting on a plant pot among flowers and long grass" },
    facts: [
      { label: "Work", text: "Camera firmware, Server, Dashboard" },
      { label: "Built with", text: "ESP32-CAM, MQTT, Django, React, AWS" },
      { label: "Result", text: "Settings update in 2 minutes, was 8 hours" },
      { label: "Made at", text: "Everyday Design Studio, Simon Fraser University" },
    ],
    links: [{ label: "Visit TurnerBox", url: "https://turnerbox.info" }],
  },
  {
    when: "2026",
    title: "VisNARN, a route planner for North American rail",
    image: { src: "/images/visnarn.webp", alt: "VisNARN at night: a yellow 743 km route from Taylor, Texas to North Little Rock, Arkansas" },
    facts: [
      { label: "Work", text: "Rail routing, Real track, Interchanges, Distance" },
      { label: "Built with", text: "TypeScript, Node.js, PostgreSQL, Vercel" },
      { label: "Used at", text: "Procor (UTLX, Marmon Rail)", logo: "procor.svg" },
    ],
    links: [
      { label: "Open the planner", url: "https://visnarn.vercel.app" },
      { label: "Code", url: "https://github.com/jkyyang/VisNarn" },
    ],
  },
];
