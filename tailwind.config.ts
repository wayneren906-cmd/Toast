import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        "apple-blue": "#007aff",
        "apple-black": "#1a1a1a",
        "apple-gray": "#fafafa",
        "apple-border": "rgba(0,0,0,0.06)",
      },
      fontFamily: {
        sans: ["Inter", "Noto Sans SC", "system-ui", "sans-serif"],
      },
      borderRadius: {
        pill: "20px",
      },
    },
  },
  plugins: [],
};
export default config;
