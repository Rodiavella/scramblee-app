import type { ActivityLevel } from "@/types/user";

export type DailyRoutine = "SEATED" | "STANDING" | "PHYSICAL";

export const DAILY_ROUTINE_OPTIONS: { value: DailyRoutine }[] = [
  { value: "SEATED" },
  { value: "STANDING" },
  { value: "PHYSICAL" },
];

const LEVELS: ActivityLevel[] = ["SEDENTARY", "LIGHT", "MODERATE", "ACTIVE", "VERY_ACTIVE"];

function exerciseDaysBase(days: number): number {
  if (days <= 0) return 0;
  if (days <= 2) return 1;
  if (days <= 4) return 2;
  return 3;
}

const ROUTINE_BONUS: Record<DailyRoutine, number> = {
  SEATED: 0,
  STANDING: 1,
  PHYSICAL: 2,
};

export function deriveActivityLevel(days: number, routine: DailyRoutine): ActivityLevel {
  const index = Math.min(LEVELS.length - 1, exerciseDaysBase(days) + ROUTINE_BONUS[routine]);
  return LEVELS[index];
}
