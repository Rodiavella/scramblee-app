import type { ColorToken } from "@/theme/colors";

export type Macro = "protein" | "carbs" | "fat";

export const MACRO_COLOR_TOKEN: Record<Macro, ColorToken> = {
  protein: "macroProtein",
  carbs: "macroCarbs",
  fat: "macroFat",
};
