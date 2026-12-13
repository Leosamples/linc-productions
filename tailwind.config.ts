import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#050505",
        panel: "#0c0c0c",
        line: "rgba(245,242,234,0.10)",
        paper: "#F5F2EA",
        muted: "#9C9890",
        // Single accent: the sun's warm amber (links, active states, key numbers).
        accent: "#F2A65A",
        // Amber for text and numbers on light (paper) sections: 5.6:1 on paper.
        "accent-ink": "#9A5412",
        // Raised dark surface (cards on ink).
        raised: "#0E0E0F",
        // Chrome/silver from the logo: UI highlights, hairlines that need presence.
        chrome: "#C8CCD2",
        // Cyan is kept for small functional uses only (e.g. the iris artwork).
        cyan: "#35B7FF",
        rust: "#C1502E",
      },
      fontFamily: {
        heading: ["var(--font-heading)", "Helvetica Neue", "Arial", "sans-serif"],
        sans: ["var(--font-body)", "Helvetica Neue", "Arial", "sans-serif"],
        logo: ["var(--font-logo)", "serif"],
      },
      maxWidth: {
        copy: "38rem",
      },
      letterSpacing: {
        tightish: "-0.01em",
      },
    },
  },
  plugins: [],
};

export default config;
