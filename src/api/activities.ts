import type { Activity, ActivityType } from "@/types/activity";
import { apiClient } from "./client";

export function getActivities() {
  return apiClient.get<Activity[]>("/activities");
}

export type CreateActivityPayload = {
  type: ActivityType;
  durationMin: number;
  distance?: number;
  floors?: number;
  intensity?: number;
  caloriesBurned?: number;
  date?: string;
};

export function createActivity(payload: CreateActivityPayload) {
  return apiClient.post<Activity>("/activities", payload);
}

export function deleteActivity(id: string) {
  return apiClient.delete<void>(`/activities/${id}`);
}
