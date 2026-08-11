import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#05070d",
          900: "#0a0e18",
          800: "#121826",
          700: "#1b2333",
        },
        signal: {
          400: "#7cf2c9",
          500: "#3ee6a8",
          600: "#1fbf88",
        },
        alert: {
          400: "#ff8f8f",
          500: "#ff5c5c",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular"],
      },
      boxShadow: {
        glow: "0 0 40px -8px rgba(62,230,168,0.35)",
      },
    },
  },
  plugins: [],
};

export default config;
