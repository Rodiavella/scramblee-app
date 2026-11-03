export const GOAL_OPTIONS = [
  { value: "LOSE" },
  { value: "MAINTAIN" },
  { value: "GAIN" },
  { value: "RECOMP" },
] as const;

export const PROTEIN_PER_KG_RANGE = { min: 0.8, max: 3.0, step: 0.1 };
export const FAT_PER_KG_RANGE = { min: 0.5, max: 1.5, step: 0.1 };
export const CARB_MIN_G = 50;

export const MACRO_SUGGESTIONS: Record<string, { protein: number; fat: number }> = {
  LOSE: { protein: 2.0, fat: 0.8 },
  MAINTAIN: { protein: 1.6, fat: 0.9 },
  GAIN: { protein: 1.8, fat: 1.0 },
  RECOMP: { protein: 2.2, fat: 0.8 },
};
