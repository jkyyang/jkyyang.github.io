import type { Entry } from "./experience";

export const education: Entry[] = [
  {
    dates: "2025 – 2027",
    runs: [{ start: "2025", end: "2027" }],
    title: "M.Eng., Computer Science",
    place: "McMaster University",
    url: "https://www.mcmaster.ca",
    crest: "mcmaster.webp",
    advisor: "Prof. Irene Ye Yuan",
    keywords: [
      { label: "Project", words: ["Human-computer interaction", "Creative teamwork", "Podcast creation"] },
      { label: "Tasks", words: ["HCI research"] },
    ],
  },
  {
    dates: "2019 – 2024",
    runs: [{ start: "2019", end: "2024" }],
    title: "B.Eng., Computer Science",
    place: "Sichuan University",
    crest: "sichuan.webp",
    keywords: [
      { label: "Project", words: ["ReflexGest", "Hand gesture recognition", "Visible light sensing"] },
      { label: "Tasks", words: ["Real-time recognition", "Microcontroller", "Photodiode array"] },
    ],
  },
];
