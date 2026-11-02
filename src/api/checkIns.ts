import type { CheckIn } from "@/types/checkIn";
import { apiClient } from "./client";

export function getLatestCheckIn() {
  return apiClient.get<CheckIn | null>("/check-ins/latest");
}

export function getLatestWeeklyCheckIn() {
  return apiClient.get<CheckIn | null>("/check-ins/latest-weekly");
}
