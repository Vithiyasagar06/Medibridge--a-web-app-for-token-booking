import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: "#265134",
          dark: "#1B3B25",
          light: "#346A46",
          soft: "#E7F0EA",
        },
        sage: {
          DEFAULT: "#CBE0D1",
          muted: "#DCEADF",
          dark: "#9FC2A9",
        },
        canvas: "#F4F6F4",
        ink: {
          DEFAULT: "#1A1F1C",
          muted: "#5A655E",
        },
      },
      borderRadius: {
        card: "16px",
      },
      boxShadow: {
        card: "0 2px 12px rgba(26, 31, 28, 0.05), 0 1px 3px rgba(26, 31, 28, 0.04)",
        elevated: "0 10px 30px rgba(38, 81, 52, 0.10)",
      },
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
