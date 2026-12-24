import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#191820",
        muted: "#77747f",
        accent: "#7357e8",
      },
      boxShadow: {
        card: "0 22px 70px rgba(34, 24, 66, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
