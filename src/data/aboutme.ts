/** The leaderboard, the contact form and the record of visits. Its code is in the homepage-scores project. */
export const service = "https://homepage-scores.vercel.app";

export const aboutMe = {
  name: "Jack Yang",
  fullName: "Jiaqi (Jack) Yang",
  /** What he builds, in two parts of about the same length, then the models. A line can break between them. */
  slogan: ["I build IoT devices, cloud services,", "data pipelines and full-stack apps.", "I also train and fine-tune AI models."],
  /** The skill set, by the kind of job, strongest first. Only names of skills on the résumé: what was built is on the next screens. */
  skills: [
    { label: "Software", text: "TypeScript, Python, Java, C++, Go, React, Next.js, Node.js" },
    { label: "Data", text: "SQL, PostgreSQL, Spark, Databricks, Snowflake, ETL, Data analysis" },
    { label: "AI", text: "PyTorch, CUDA, Pre-training, LoRA fine-tuning, Evaluation, LLM agents" },
    { label: "Cloud", text: "Azure, AWS, Docker, Kubernetes, Terraform, CI/CD" },
    { label: "IoT", text: "On-device machine learning, ESP32, MQTT, AWS IoT" },
  ],
  place: "Mississauga, Ontario",
  email: "jackyyang320@gmail.com",
  discord: "jkyyang",
  /** Games, in the last field of the first screen. The first logo is the name itself. */
  offDuty: [
    { name: "Cities: Skylines", logo: "/art/logos/skylines.webp" },
    { name: "Cities: Skylines II", logo: "/art/logos/skylines2.webp" },
  ],
  /** The sign on the first screen, which leads there. */
  seeking: { what: "Seeking new grad roles", detail: "Software, data and AI, from April 2027" },
  /** For work, at the foot of the first screen. Steam and Discord, for free time, stand under "Off duty" there. */
  links: [
    { label: "Email", icon: "mail", url: "mailto:jackyyang320@gmail.com" },
    { label: "LinkedIn", icon: "linkedin", url: "https://www.linkedin.com/in/jkyyang" },
    { label: "GitHub", icon: "github", url: "https://github.com/jkyyang" },
    { label: "Google Scholar", icon: "scholar", url: "https://scholar.google.ca/citations?user=KqMkTxcAAAAJ" },
  ],
  steam: "https://steamcommunity.com/profiles/76561198835196488",
};
