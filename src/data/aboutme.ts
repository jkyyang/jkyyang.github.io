/** The leaderboard and the contact form. Its code is in the homepage-scores project. */
export const service = "https://homepage-scores.vercel.app";

export const aboutMe = {
  name: "Jack Yang",
  fullName: "Jiaqi (Jack) Yang",
  /** Two clauses. A line can break between them. */
  slogan: [
    [
      { text: "From " },
      { text: "sensor", style: "text-land" },
      { text: " to " },
      { text: "cloud", style: "text-sky" },
      { text: " to screen," },
    ],
    [{ text: "I build the whole line." }],
  ],
  /** The stops of the slogan, each with tools from the jobs and papers on the résumé. The colours are the slogan's. */
  facts: [
    { label: "Sensor", text: "ESP32 firmware, MQTT, PyTorch", style: "text-land" },
    { label: "Cloud", text: "Python, SQL, PostgreSQL, Azure, AWS, Docker", style: "text-sky" },
    { label: "Screen", text: "TypeScript, React, Next.js" },
    { label: "AI", text: "LLM agents, LLM evaluation, Claude API, Azure OpenAI" },
    { label: "Next stop", text: "Full-time software, data or AI role, from May 2027" },
    { label: "Home", text: "Mississauga, Ontario" },
  ],
  email: "jackyyang320@gmail.com",
  links: [
    { label: "GitHub", icon: "github", url: "https://github.com/jkyyang" },
    { label: "LinkedIn", icon: "linkedin", url: "https://www.linkedin.com/in/jkyyang" },
    { label: "Google Scholar", icon: "scholar", url: "https://scholar.google.ca/citations?user=KqMkTxcAAAAJ" },
  ],
};
