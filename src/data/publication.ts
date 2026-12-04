import type { Item } from "./item";

/** The keywords are the authors' own, from the papers. Pictures are parts of figures from the papers themselves. The podcast paper has only tables, so it shows its first page. Long titles stop at the colon. */
export const publications: Item[] = [
  {
    when: "2024",
    title: "Learning Long-form Video Prior via Generative Pre-Training",
    image: { src: "/images/papers/storyboard.webp", alt: "Part of figure 5: one frame of a storyboard our model wrote, with two faces drawn as key points" },
    facts: [
      { label: "Keywords", text: "Generative pre-training, Long-form video prior, Storyboard generation" },
      { label: "Method", text: "GPT model, Storyboard20K dataset" },
      { label: "Venue", text: "arXiv" },
    ],
    links: [{ label: "Read the paper", url: "https://arxiv.org/abs/2404.15909" }],
  },
  {
    when: "2025",
    title: "ReflexGest: Recognizing Hand Gestures Under VLC-Capable Lamps",
    image: { src: "/images/papers/reflexgest.webp", alt: "Figure 1: a lamp shines on a moving hand, a sensor in the lamp reads the reflection, and the screen shows the gesture", whole: true },
    facts: [
      { label: "Keywords", text: "Hand gesture recognition, Visible light sensing, Visible light communication, Integrated sensing and communication, Human-computer interaction" },
      { label: "Method", text: "Photodiode, Domain adaptation" },
      { label: "Result", text: "Over 90% accuracy, Real time" },
      { label: "Venue", text: "IEEE Transactions on Mobile Computing" },
    ],
    links: [{ label: "Read the paper", url: "https://doi.org/10.1109/tmc.2025.3545340" }],
  },
  {
    when: "2026",
    title: "Exploring Collaborative Podcast Creation",
    image: { src: "/images/papers/podcast.webp", alt: "The first page of the paper, with its title, authors and abstract" },
    facts: [
      { label: "Keywords", text: "Collaborative creativity, Creative workflows, Podcast production, Multimodal collaboration" },
      { label: "Method", text: "Diary study, Interviews, 14 creators" },
      { label: "Venue", text: "Proceedings of the ACM on Human-Computer Interaction" },
    ],
    links: [{ label: "Read the paper", url: "https://doi.org/10.1145/3799443" }],
  },
];
