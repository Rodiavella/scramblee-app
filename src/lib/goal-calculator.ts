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

export function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export function roundToNearestTen(value: number): number {
  return Math.round(value / 10) * 10;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
