import type { Item } from "./item";

/** The keywords are the authors' own, from the papers. Pictures are parts of figures from the papers themselves. The podcast paper has only tables, so it shows the top of its first page. Long titles stop at the colon. */
export const publications: Item[] = [
  {
    when: "2024",
    title: "Learning Long-form Video Prior via Generative Pre-Training",
    short: "Long-form Video Prior",
    image: { src: "/images/papers/storyboard.webp", alt: "Part of figure 5: one frame of a storyboard our model wrote, with two faces drawn as key points", keep: "left" },
    explain: {
      scene: "video",
      figure: { name: "Figure 5", text: "Part of one frame our model wrote, with two faces." },
      steps: [
        { name: "Film", text: "Only the places of people and things stay. The pixels go." },
        { name: "Numbers", text: "Every place becomes numbers in a text." },
        { name: "Next shot", text: "GPT reads the text and writes the next shot." },
      ],
    },
    place: { text: "arXiv" },
    facts: [
      { label: "Keywords", text: "Generative pre-training, Long-form video prior, Storyboard generation" },
      { label: "Method", text: "GPT model, Storyboard20K dataset" },
    ],
    links: [{ label: "Read the paper", url: "https://arxiv.org/abs/2404.15909" }],
  },
  {
    when: "2025",
    title: "ReflexGest: Recognizing Hand Gestures Under VLC-Capable Lamps",
    short: "ReflexGest",
    image: { src: "/images/papers/reflexgest.webp", alt: "Figure 1: a lamp shines on a moving hand, a sensor in the lamp reads the reflection, and the screen shows the gesture", whole: true },
    explain: {
      scene: "reflex",
      figure: { name: "Figure 1", text: "A hand moves under a lamp, and the screen shows the gesture." },
      steps: [
        { name: "Lamp", text: "Four parts of one lamp flicker at four speeds." },
        { name: "Hand", text: "One sensor tells them apart, so it knows where the hand goes." },
        { name: "Table", text: "Every table changes the signal. Training leaves the table out." },
      ],
    },
    place: { text: "IEEE Transactions on Mobile Computing" },
    facts: [
      { label: "Keywords", text: "Hand gesture recognition, Visible light sensing, Visible light communication, Integrated sensing and communication, Human-computer interaction" },
      { label: "Method", text: "Photodiode, Domain adaptation" },
      { label: "Result", text: "Over 90% accuracy" },
    ],
    links: [{ label: "Read the paper", url: "https://doi.org/10.1109/tmc.2025.3545340" }],
  },
  {
    when: "2026",
    title: "Exploring Collaborative Podcast Creation",
    short: "Collaborative Podcast Creation",
    image: { src: "/images/papers/podcast.webp", alt: "The top of the paper's first page, with its title, authors and abstract", whole: true, keep: "left" },
    explain: {
      scene: "podcast",
      figure: { name: "Page 1", text: "A study with 14 creators, by interviews and diaries." },
      steps: [
        { name: "Story", text: "Ideas lie in many tools. A Story Architect could join them." },
        { name: "Recording", text: "Plans wear people out. A Live Collaborator could help as they talk." },
        { name: "Listeners", text: "A growing crowd is too much work. A Feedback Proxy could speak for it." },
      ],
    },
    place: { text: "Proceedings of the ACM on Human-Computer Interaction" },
    facts: [
      { label: "Keywords", text: "Collaborative creativity, Creative workflows, Podcast production, Multimodal collaboration" },
      { label: "Method", text: "Diary study, Interviews, 14 creators" },
    ],
    links: [{ label: "Read the paper", url: "https://doi.org/10.1145/3799443" }],
  },
];
