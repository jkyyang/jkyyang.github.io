import type { Item } from "./item";

/** Pictures are parts of figures from the papers themselves. The podcast paper has only a table, so it has a drawing. Long titles stop at the colon. */
export const publications: Item[] = [
  {
    when: "2024",
    title: "Learning Long-form Video Prior via Generative Pre-Training",
    image: { src: "/images/papers/storyboard.webp", alt: "Part of figure 5: one frame of a storyboard our model wrote, with two faces drawn as key points" },
    facts: [
      { label: "Topic", text: "Long-form video, Storyboards" },
      { label: "Method", text: "GPT model, Storyboard20K dataset" },
      { label: "Venue", text: "arXiv" },
    ],
    links: [{ label: "Read the paper", url: "https://arxiv.org/abs/2404.15909" }],
  },
  {
    when: "2025",
    title: "ReflexGest: Recognizing Hand Gestures Under VLC-Capable Lamps",
    image: { src: "/images/papers/reflexgest.webp", alt: "Part of figure 11: a hand held under the ReflexGest prototype, a desk lamp with LED arrays" },
    facts: [
      { label: "Topic", text: "Hand gestures, Visible light" },
      { label: "Method", text: "Photodiode, Domain adaptation" },
      { label: "Result", text: "Over 90% accuracy, Real time" },
      { label: "Venue", text: "IEEE Transactions on Mobile Computing" },
    ],
    links: [{ label: "Read the paper", url: "https://doi.org/10.1109/tmc.2025.3545340" }],
  },
  {
    when: "2026",
    title: "Exploring Collaborative Podcast Creation",
    image: { src: "/images/papers/podcast.svg", alt: "Line drawing of two microphones with a sound wave between them" },
    facts: [
      { label: "Topic", text: "Podcast creation, Creative teamwork" },
      { label: "Method", text: "Diary study, Interviews, 14 creators" },
      { label: "Venue", text: "Proceedings of the ACM on Human-Computer Interaction" },
    ],
    links: [{ label: "Read the paper", url: "https://doi.org/10.1145/3799443" }],
  },
];
