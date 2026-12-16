/**
 * Colors/radius mirror design-system.md §2/§4.1 (also in src/theme/colors.ts
 * and src/theme/radius.ts — duplicated because this file is loaded by plain
 * Node, not through the app's TS/Metro pipeline). Keep both in sync by hand.
 */

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "#1E1E1E",
        foreground: "#F4F4E7",
        card: "#2B2E31",
        "card-foreground": "#F4F4E7",
        popover: "#2B2E31",
        "popover-foreground": "#F4F4E7",
        primary: "#F28A3C",
        "primary-foreground": "#1E1E1E",
        secondary: "#A4A59E",
        "secondary-foreground": "#1E1E1E",
        muted: "#373A3C",
        "muted-foreground": "#A4A59E",
        accent: "#373A3C",
        "accent-foreground": "#F4F4E7",
        destructive: "#EF5241",
        border: "#434647",
        input: "#434647",
        ring: "#F28A3C",
        "chart-4": "#A58CC7",
        track: "#373A3C",
        "energy-intake": "#F28A3C",
        "macro-protein": "#BFD454",
        "macro-carbs": "#3BA99C",
        "macro-fat": "#E9639B",
        water: "#4A7FC1",
        steps: "#F2C14E",
        workouts: "#A58CC7",
        "status-success": "#7DBB6F",
        "status-warning": "#F2C14E",
      },
      borderRadius: {
        xsm: "4px",
        sm: "8px",
        md: "12px",
        lg: "16px",
        xl: "24px",
        "2xl": "32px",
        "3xl": "40px",
        "4xl": "48px",
      },
    },
  },
  plugins: [],
};
