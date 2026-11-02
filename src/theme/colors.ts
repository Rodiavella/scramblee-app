/**
 * Mirrors design-system.md §2 (dark theme — the only theme implemented so far).
 * Also duplicated as plain hex in tailwind.config.js (Node can't require this
 * .ts file from a CJS config loader) — keep the two in sync by hand.
 */
export const colors = {
  background: "#1E1E1E",
  foreground: "#F4F4E7",
  card: "#2B2E31",
  cardForeground: "#F4F4E7",
  popover: "#2B2E31",
  popoverForeground: "#F4F4E7",
  primary: "#F28A3C",
  primaryForeground: "#1E1E1E",
  secondary: "#A4A59E",
  secondaryForeground: "#1E1E1E",
  muted: "#373A3C",
  mutedForeground: "#A4A59E",
  accent: "#373A3C",
  accentForeground: "#F4F4E7",
  destructive: "#EF5241",
  border: "#434647",
  input: "#434647",
  ring: "#F28A3C",
  track: "#373A3C",
  energyIntake: "#F28A3C",
  macroProtein: "#BFD454",
  macroCarbs: "#3BA99C",
  macroFat: "#E9639B",
  water: "#4A7FC1",
  steps: "#F2C14E",
  workouts: "#A58CC7",
  statusSuccess: "#7DBB6F",
  statusWarning: "#F2C14E",
} as const;

export type ColorToken = keyof typeof colors;
