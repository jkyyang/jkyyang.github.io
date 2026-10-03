export interface Publication {
  title: string;
  authors: string[];
  venue: string;
  year: number;
  summary: string;
  url: string;
}

export const publications: Publication[] = [
  {
    title:
      "Exploring Collaborative Podcast Creation: Practices, Challenges, and Future Technology Roles in Creative Workflows",
    authors: ["Ye Yuan", "Ruotong Wang", "Jan Cao", "Lu Xian", "Jiaqi Yang", "Svetlana Yarosh"],
    venue: "Proceedings of the ACM on Human-Computer Interaction",
    year: 2026,
    summary: "A diary and interview study of how 14 podcast creators work together.",
    url: "https://doi.org/10.1145/3799443",
  },
  {
    title: "ReflexGest: Recognizing Hand Gestures Under VLC-Capable Lamps",
    authors: ["Ziwei Liu", "Jifei Zhu", "Jiaqi Yang", "Yimao Sun", "Yanbing Yang", "Jun Luo"],
    venue: "IEEE Transactions on Mobile Computing",
    year: 2025,
    summary: "Recognizes hand gestures in real time with a photodiode array, at over 90% accuracy.",
    url: "https://doi.org/10.1109/tmc.2025.3545340",
  },
  {
    title: "Learning Long-form Video Prior via Generative Pre-Training",
    authors: [
      "Jinheng Xie", "Jiajun Feng", "Zhaoxu Tian", "Kevin Qinghong Lin", "Yawen Huang", "Xi Xia",
      "Nanxu Gong", "Xu Zuo", "Jiaqi Yang", "Yefeng Zheng", "Mike Zheng Shou",
    ],
    venue: "arXiv",
    year: 2024,
    summary: "Trains a GPT model on storyboards, using the Storyboard20K dataset.",
    url: "https://arxiv.org/abs/2404.15909",
  },
];
