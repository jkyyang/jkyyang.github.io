export interface Publication {
  title: string;
  venue: string;
  year: number;
  summary: string;
  /** What the paper is about, as a line drawing in public/art/papers. */
  art: string;
  url: string;
}

export const publications: Publication[] = [
  {
    title:
      "Exploring Collaborative Podcast Creation: Practices, Challenges, and Future Technology Roles in Creative Workflows",
    venue: "Proceedings of the ACM on Human-Computer Interaction",
    year: 2026,
    summary: "A diary and interview study of how 14 podcast creators work together.",
    art: "podcast",
    url: "https://doi.org/10.1145/3799443",
  },
  {
    title: "ReflexGest: Recognizing Hand Gestures Under VLC-Capable Lamps",
    venue: "IEEE Transactions on Mobile Computing",
    year: 2025,
    summary: "Recognizes hand gestures in real time with a photodiode array, at over 90% accuracy.",
    art: "gesture",
    url: "https://doi.org/10.1109/tmc.2025.3545340",
  },
  {
    title: "Learning Long-form Video Prior via Generative Pre-Training",
    venue: "arXiv",
    year: 2024,
    summary: "Trains a GPT model on storyboards, using the Storyboard20K dataset.",
    art: "storyboard",
    url: "https://arxiv.org/abs/2404.15909",
  },
];
