import type { Goal, GoalTargetType } from "./goal";

export type UserGoal = {
  id: string;
  userId: string;
  tdeeAtStart: number | null;
  goal: Goal;
  calorieGoal: number;
  proteinGoal: number;
  carbGoal: number;
  fatGoal: number;
  targetType: GoalTargetType | null;
  targetWeightKg: number | null;
  targetBodyFatPercent: number | null;
  targetDurationMonths: number | null;
  startDate: string;
  endDate: string | null;
};
