import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "1rem",
      screens: { "2xl": "1200px" },
    },
    extend: {
      colors: {
        ink: {
          DEFAULT: "#0A1E2E",
          900: "#0A1E2E",
          800: "#10293D",
          700: "#16394F",
          600: "#1E4A63",
          500: "#2A5C77",
        },
        teal: {
          DEFAULT: "#0E7490",
          700: "#0E7490",
          600: "#0C6780",
          500: "#0F829F",
          100: "#D8EEF4",
          50: "#EFF8FA",
        },
        paper: {
          DEFAULT: "#FAF7F2",
          dark: "#F3EFE8",
        },
        amber: {
          DEFAULT: "#F59E0B",
          600: "#D97706",
          100: "#FEF3C7",
        },
        border: "#E4DDD2",
        muted: "#5C6B77",
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      borderRadius: {
        lg: "12px",
        md: "10px",
        sm: "8px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(10, 30, 46, 0.06), 0 4px 16px rgba(10, 30, 46, 0.06)",
        lift: "0 4px 8px rgba(10, 30, 46, 0.08), 0 12px 32px rgba(10, 30, 46, 0.10)",
      },
    },
  },
  plugins: [],
};

export default config;
