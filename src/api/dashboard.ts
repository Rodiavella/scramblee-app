import type { WeeklyBalance } from "@/types/weeklyBalance";
import { apiClient } from "./client";

export function getWeeklyBalance() {
  return apiClient.get<WeeklyBalance>("/dashboard/weekly-balance");
}
