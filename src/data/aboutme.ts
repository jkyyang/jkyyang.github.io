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
  /** The skills are those on the résumé. Jobs and degrees are on the timeline, so not here. */
  facts: [
    { label: "Looking for", text: "Full-time software, data or AI engineering, from May 2027" },
    { label: "Languages", text: "Python, TypeScript, JavaScript, SQL, Java, C++, Go" },
    { label: "Web and IoT", text: "React, Node.js, FastAPI, Django, ESP32, MQTT" },
    { label: "Data", text: "PostgreSQL, Azure SQL, Databricks, Snowflake, Power BI" },
    { label: "Cloud", text: "AWS, Azure, Docker, Kubernetes, Terraform" },
    { label: "AI", text: "LLM agents, LLM evaluation, RAG, MCP servers, PyTorch" },
    { label: "Home", text: "Mississauga, Ontario" },
  ],
  email: "jackyyang320@gmail.com",
  links: [
    { label: "GitHub", icon: "github", url: "https://github.com/jkyyang" },
    { label: "LinkedIn", icon: "linkedin", url: "https://www.linkedin.com/in/jkyyang" },
    { label: "Google Scholar", icon: "scholar", url: "https://scholar.google.ca/citations?user=KqMkTxcAAAAJ" },
  ],
};
