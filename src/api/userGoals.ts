import type { UserGoal } from "@/types/userGoal";
import { apiClient } from "./client";

export function getGoalByDate(date: string) {
  const params = new URLSearchParams({ date });
  return apiClient.get<UserGoal | null>(
    `/user-goals/by-date?${params.toString()}`,
  );
}
