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

/**
 * `from`/`to` are naive local-day boundaries (no timezone suffix, e.g.
 * from lib/date-utils.ts's dayRange()) — a bare date string would be
 * ambiguous to the server, which has no idea what timezone the caller
 * is in and would resolve it against its own (production: UTC) clock,
 * silently returning the wrong day for anyone behind UTC whenever their
 * local day and the server's UTC day disagree.
 */
export function getGoalByDate(from: string, to: string) {
  const params = new URLSearchParams({ from, to });
  return apiClient.get<UserGoal | null>(
    `/user-goals/by-date?${params.toString()}`,
  );
}
