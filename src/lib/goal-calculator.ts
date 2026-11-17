import type { Goal } from "@/types/goal";

const KCAL_PER_KG_BODY_FAT = 7700;

export function weeklyChangeKg(dailyDeltaKcal: number): number {
  return (dailyDeltaKcal * 7) / KCAL_PER_KG_BODY_FAT;
}

export function dailyDeltaFromWeeklyKg(weeklyKg: number): number {
  return (weeklyKg * KCAL_PER_KG_BODY_FAT) / 7;
}

export type PaceTone = "light" | "moderate" | "aggressive" | "veryAggressive";

export function classifyLossPace(percentPerWeek: number): PaceTone {
  if (percentPerWeek <= 0.5) return "light";
  if (percentPerWeek <= 0.75) return "moderate";
  if (percentPerWeek <= 1) return "aggressive";
  return "veryAggressive";
}

export function classifyGainPace(percentPerWeek: number): PaceTone {
  if (percentPerWeek <= 0.25) return "light";
  if (percentPerWeek <= 0.5) return "moderate";
  return "aggressive";
}

export function calculateCalorieGoal(goal: Goal, tdee: number, deltaMagnitude: number): number {
  if (goal === "LOSE") return Math.round(tdee - deltaMagnitude);
  if (goal === "GAIN") return Math.round(tdee + deltaMagnitude);
  if (goal === "RECOMP") return Math.round(tdee - deltaMagnitude);
  return Math.round(tdee);
}

export function calculateMacroGoals(calorieGoal: number, weightKg: number, proteinPerKg: number, fatPerKg: number) {
  const proteinGoal = Math.round(weightKg * proteinPerKg);
  const fatGoal = Math.round(weightKg * fatPerKg);
  const carbGoal = Math.max(0, Math.round((calorieGoal - proteinGoal * 4 - fatGoal * 9) / 4));
  return { proteinGoal, fatGoal, carbGoal };
}

export const DELTA_RANGE = { min: 0, max: 1000 };

export type PaceRange = { min: number; max: number; step: number; initial: number };

export const PACE_RANGE_METRIC: Record<"LOSE" | "GAIN", PaceRange> = {
  LOSE: { min: 0.1, max: 1.0, step: 0.05, initial: 0.5 },
  GAIN: { min: 0.1, max: 0.5, step: 0.05, initial: 0.25 },
};

export const PACE_RANGE_IMPERIAL: Record<"LOSE" | "GAIN", PaceRange> = {
  LOSE: { min: 0.2, max: 2.2, step: 0.1, initial: 1.1 },
  GAIN: { min: 0.2, max: 1.1, step: 0.1, initial: 0.5 },
};

export const RECOMP_RANGE_METRIC: PaceRange = { min: -0.25, max: 0.25, step: 0.05, initial: 0 };
export const RECOMP_RANGE_IMPERIAL: PaceRange = { min: -0.5, max: 0.5, step: 0.1, initial: 0 };

export function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export function roundToNearestTen(value: number): number {
  return Math.round(value / 10) * 10;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
