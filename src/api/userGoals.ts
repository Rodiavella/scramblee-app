import type { Goal, GoalTargetType } from "@/types/goal";
import type { UserGoal } from "@/types/userGoal";
import { apiClient } from "./client";

export function getActiveGoal() {
  return apiClient.get<UserGoal | null>("/user-goals/active");
}

export type CreateUserGoalPayload = {
  goal: Goal;
  calorieGoal: number;
  proteinGoal: number;
  carbGoal: number;
  fatGoal: number;
  targetType?: GoalTargetType;
  targetWeightKg?: number;
  targetBodyFatPercent?: number;
  targetDurationMonths?: number;
};

export function createUserGoal(payload: CreateUserGoalPayload) {
  return apiClient.post<UserGoal>("/user-goals", payload);
}

export function getGoalByDate(date: string) {
  const params = new URLSearchParams({ date });
  return apiClient.get<UserGoal | null>(
    `/user-goals/by-date?${params.toString()}`,
  );
}
