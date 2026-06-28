import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/features/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#17211c",
        mist: "#f5f7f4",
        line: "#dfe7df",
        leaf: "#1f8a5b",
        aqua: "#0e8f91",
        sun: "#c98518",
        coral: "#d85745",
        grape: "#7c5ad7"
      },
      boxShadow: {
        soft: "0 20px 60px rgba(21, 35, 29, 0.09)",
        lift: "0 12px 30px rgba(21, 35, 29, 0.12)"
      }
    }
  },
  plugins: []
};

export default config;
