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
  /** By the kind of job: what was built, then what it was built with. All of it is in the jobs and papers on the résumé. */
  facts: [
    { label: "Software", text: "Data portal, pipeline monitor, device dashboard", more: "TypeScript, React, Next.js, Node.js, Python, Django" },
    { label: "Data", text: "Database migration, nightly pipelines, reporting", more: "SQL, Python, PostgreSQL, DB2, Azure Synapse, Power BI", style: "text-sky" },
    { label: "AI", text: "Agent that repairs failed data loads, tested on real failures", more: "Azure OpenAI, Claude API, LLM evaluation, PyTorch" },
    { label: "IoT", text: "Camera firmware that sends field data to the cloud", more: "ESP32, MQTT, AWS, Docker", style: "text-land" },
    { label: "Next stop", text: "Full-time software, data or AI role, from May 2027", more: "Mississauga, Ontario" },
    { label: "Off duty", text: "Cities: Skylines, Cities: Skylines II and other city builders" },
  ],
  email: "jackyyang320@gmail.com",
  /** Discord has no page to link to, so the name is copied. */
  discord: "jkyyang",
  steam: "https://steamcommunity.com/profiles/76561198835196488",
  links: [
    { label: "GitHub", icon: "github", url: "https://github.com/jkyyang" },
    { label: "LinkedIn", icon: "linkedin", url: "https://www.linkedin.com/in/jkyyang" },
    { label: "Google Scholar", icon: "scholar", url: "https://scholar.google.ca/citations?user=KqMkTxcAAAAJ" },
  ],
};
