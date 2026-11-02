import type { Workout } from "@/types/workout";
import { apiClient } from "./client";

export function getWorkouts() {
  return apiClient.get<Workout[]>("/workouts");
}
