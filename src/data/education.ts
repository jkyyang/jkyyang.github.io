import type { Entry } from "./experience";

export const education: Entry[] = [
  {
    dates: "Jan 2025 – Apr 2027",
    runs: [{ start: "2025-01", end: "2027-04" }],
    title: "M.Eng., Computer Science",
    place: "McMaster University",
    url: "https://www.mcmaster.ca",
    crest: "mcmaster.webp",
    advisor: { name: "Prof. Irene Ye Yuan", url: "https://www.eng.mcmaster.ca/cas/faculty/dr-irene-ye-yuan/" },
    city: "Hamilton, Ontario, Canada",
    short: "McMaster",
    keywords: [
      { label: "Project", words: ["Human-computer interaction", "Creative teamwork", "Podcast creation"] },
      { label: "Tasks", words: ["HCI research"] },
    ],
  },
  {
    dates: "Sep 2019 – Aug 2024",
    runs: [{ start: "2019-09", end: "2024-08" }],
    title: "B.Eng., Computer Science",
    place: "Sichuan University",
    crest: "sichuan.webp",
    city: "Chengdu, China",
    short: "Sichuan University",
    keywords: [
      { label: "Project", words: ["ReflexGest", "Hand gesture recognition", "Visible light sensing"] },
      { label: "Tasks", words: ["Real-time recognition", "Microcontroller", "Photodiode array"] },
    ],
  },
];
