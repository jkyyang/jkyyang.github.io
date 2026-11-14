import type { Item } from "./item";

/** Pictures are parts of figures from the papers themselves. Long titles stop at the colon. */
export const publications: Item[] = [
  {
    title: "Exploring Collaborative Podcast Creation",
    image: { src: "/images/papers/podcast.webp", alt: "Part of figure 1: what podcast teams do, with whom and with which tools, in preparation and recording" },
    facts: [
      { label: "Topic", text: "Podcast creation, Creative teamwork" },
      { label: "Method", text: "Diary study, Interviews, 14 creators" },
      { label: "Venue", text: "Proceedings of the ACM on Human-Computer Interaction, 2026" },
    ],
    links: [{ label: "Read the paper", url: "https://doi.org/10.1145/3799443" }],
  },
  {
    title: "ReflexGest: Recognizing Hand Gestures Under VLC-Capable Lamps",
    image: { src: "/images/papers/reflexgest.webp", alt: "Part of figure 11: a hand held under the ReflexGest prototype, a desk lamp with LED arrays" },
    facts: [
      { label: "Topic", text: "Hand gestures, Visible light" },
      { label: "Method", text: "Photodiode, Domain adaptation" },
      { label: "Result", text: "Over 90% accuracy, Real time" },
      { label: "Venue", text: "IEEE Transactions on Mobile Computing, 2025" },
    ],
    links: [{ label: "Read the paper", url: "https://doi.org/10.1109/tmc.2025.3545340" }],
  },
  {
    title: "Learning Long-form Video Prior via Generative Pre-Training",
    image: { src: "/images/papers/storyboard.webp", alt: "Part of figure 5: one frame of a storyboard our model wrote, with two faces drawn as key points" },
    facts: [
      { label: "Topic", text: "Long-form video, Storyboards" },
      { label: "Method", text: "GPT model, Storyboard20K dataset" },
      { label: "Venue", text: "arXiv, 2024" },
    ],
    links: [{ label: "Read the paper", url: "https://arxiv.org/abs/2404.15909" }],
  },
];
