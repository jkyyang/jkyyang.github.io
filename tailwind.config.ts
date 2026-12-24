import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Each has a night value: src/app/globals.css.
        paper: "var(--paper)",
        sky: "var(--sky)",
        land: "var(--land)", // white text on it passes 4.5:1
        ink: "var(--ink)",
        muted: "var(--muted)",
        rule: "var(--rule)",
      },
      fontFamily: { sans: ["var(--font-barlow)", "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
} satisfies Config;
