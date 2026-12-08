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

export function getGoalByDate(from: string, to: string) {
  const params = new URLSearchParams({ from, to });
  return apiClient.get<UserGoal | null>(
    `/user-goals/by-date?${params.toString()}`,
  );
}

export function getUserGoals() {
  return apiClient.get<UserGoal[]>("/user-goals");
}
