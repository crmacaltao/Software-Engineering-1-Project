import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        forest: "#14532d",
        gold: "#eab308",
      },
    },
  },
  plugins: [],
};

export default config;
