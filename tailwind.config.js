/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#0B3A5B",
          light: "#16507A",
          dark: "#072942",
        },
        teal: {
          DEFAULT: "#1A8A7E",
          hover: "#147268",
          light: "#E6F4F2",
        },
        priority: {
          high: "#C0392B",
          medium: "#F2A900",
          low: "#1A8A7E",
        },
        surface: {
          card: "#EEF3F6",
          map: "#DCEAE5",
          muted: "#5B6B7B",
        },
      },
      fontFamily: {
        serif: ['"Source Serif 4"', "Merriweather", "Georgia", "serif"],
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
      },
      borderRadius: {
        lg: "0.75rem",
        md: "0.5rem",
        sm: "0.375rem",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
