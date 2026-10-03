import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        sky: "#0f5bd0",
        livery: "#ffcb1f", // the yellow of the train and the plane's tail
        ink: "#0e1a30",
        muted: "#4d586b",
        rule: "#d5dae3",
      },
      fontFamily: { sans: ["var(--font-barlow)", "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
} satisfies Config;
