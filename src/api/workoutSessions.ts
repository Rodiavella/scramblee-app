import type { WorkoutSessionSummary } from "@/types/workoutSession";
import { apiClient } from "./client";

export function getWorkoutSessions() {
  return apiClient.get<WorkoutSessionSummary[]>("/workout-sessions");
}
