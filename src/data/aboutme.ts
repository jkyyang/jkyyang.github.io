/** The leaderboard and the contact form. Its code is in the homepage-scores project. */
export const service = "https://homepage-scores.vercel.app";

export const aboutMe = {
  name: "Jack Yang",
  fullName: "Jiaqi (Jack) Yang",
  /** Three clauses. A line can break between them. */
  slogan: [
    [
      { text: "From IoT " },
      { text: "sensor", style: "text-land" },
      { text: " to " },
      { text: "cloud", style: "text-sky" },
      { text: " to full-stack app," },
    ],
    [{ text: "from data to fine-tuned model," }],
    [{ text: "I build the whole line." }],
  ],
  /** The skill set, by the kind of job, strongest first. Only names of skills on the résumé: what was built is on the next screens. */
  facts: [
    { label: "Software", text: "TypeScript, Python, Java, C++, Go, React, Next.js, Node.js" },
    { label: "Data", text: "SQL, PostgreSQL, Spark, Databricks, Snowflake, ETL, Data analysis" },
    { label: "AI", text: "PyTorch, CUDA, Pre-training, LoRA fine-tuning, Evaluation, LLM agents" },
    { label: "Cloud", text: "Azure, AWS, Docker, Kubernetes, Terraform, CI/CD", style: "text-sky" },
    { label: "IoT", text: "Embedded systems, On-device machine learning, ESP32, MQTT, AWS IoT", style: "text-land" },
    { label: "Based in", text: "Mississauga, Ontario" },
  ],
  email: "jackyyang320@gmail.com",
  discord: "jkyyang",
  /** Games. The first logo is the name itself. The last is the game on this page. */
  offDuty: [
    { name: "Cities: Skylines", logo: "/art/logos/skylines.webp" },
    { name: "Cities: Skylines II", logo: "/art/logos/skylines2.webp", short: "II" },
    { name: "My own game", url: "#game" },
  ],
  /** The sign on the first screen, the loudest thing there after the name. */
  seeking: { what: "Seeking new grad roles", detail: "Software, data and AI, from April 2027" },
  links: [
    { label: "Email", icon: "mail", url: "mailto:jackyyang320@gmail.com" },
    { label: "LinkedIn", icon: "linkedin", url: "https://www.linkedin.com/in/jkyyang" },
    { label: "GitHub", icon: "github", url: "https://github.com/jkyyang" },
    { label: "Google Scholar", icon: "scholar", url: "https://scholar.google.ca/citations?user=KqMkTxcAAAAJ" },
    { label: "Steam", icon: "steam", url: "https://steamcommunity.com/profiles/76561198835196488" },
  ],
};
