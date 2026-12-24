import type { Item } from "./item";

export const projects: Item[] = [
  {
    when: "2023 – 2025",
    title: "TurnerBox, a camera box that watches a garden",
    short: "TurnerBox",
    image: { src: "/images/turnerbox.webp", alt: "A bright red TurnerBox sitting on a plant pot among flowers and long grass" },
    place: { label: "Developed at", text: "Everyday Design Studio, Simon Fraser University" },
    facts: [
      { label: "Work", text: "Camera firmware, Server, Dashboard" },
      { label: "Built with", text: "ESP32-CAM, MQTT, Django, React, AWS" },
      { label: "Result", text: "Settings update in 2 minutes, was 8 hours" },
    ],
    links: [{ label: "Visit TurnerBox", url: "https://turnerbox.info" }],
  },
  {
    when: "2026",
    title: "VisNARN, a route planner for North American rail",
    short: "VisNARN",
    image: { src: "/images/visnarn.webp", alt: "VisNARN at night: a yellow 743 km route from Taylor, Texas to North Little Rock, Arkansas", keep: "right" },
    place: { label: "Used at", text: "Procor (UTLX, Marmon Rail)", logo: "procor.svg" },
    facts: [
      { label: "Work", text: "Rail routing, Real track, Interchanges, Distance" },
      { label: "Built with", text: "TypeScript, Node.js, PostgreSQL, Vercel" },
    ],
    links: [
      { label: "Open the planner", url: "https://visnarn.vercel.app" },
      { label: "Code", url: "https://github.com/jkyyang/VisNarn" },
    ],
  },
  {
    when: "2026",
    title: "MeetingRole, a meeting room with an AI assistant",
    short: "MeetingRole",
    image: { src: "/images/meetingrole.webp", alt: "A MeetingRole meeting: three people, sticky notes on a shared board, and the assistant answering a question with two sources", keep: "left", top: true },
    facts: [
      { label: "Work", text: "Live video, Transcript, Board, Cited answers" },
      { label: "Built with", text: "TypeScript, React, LiveKit, MongoDB" },
    ],
    links: [],
  },
];
