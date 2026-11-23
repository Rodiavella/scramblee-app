import type {
  ActiveCalorieRedistribution,
  CalorieRedistributionSuggestion,
} from "@/types/calorieRedistribution";
import { apiClient } from "./client";

export function getCalorieRedistributionSuggestion(
  date: string,
  daysToSpread?: number,
) {
  const params = new URLSearchParams({ date });
  if (daysToSpread != null) params.set("daysToSpread", String(daysToSpread));
  return apiClient.get<CalorieRedistributionSuggestion>(
    `/calorie-redistribution/suggestion?${params.toString()}`,
  );
}

export function getActiveCalorieRedistribution(date: string) {
  const params = new URLSearchParams({ date });
  return apiClient.get<ActiveCalorieRedistribution>(
    `/calorie-redistribution/active?${params.toString()}`,
  );
}

export function createCalorieRedistribution(date: string, daysToSpread: number) {
  return apiClient.post<ActiveCalorieRedistribution>("/calorie-redistribution", {
    date,
    daysToSpread,
  });
}

export function cancelCalorieRedistribution(id: string) {
  return apiClient.delete<void>(`/calorie-redistribution/${id}`);
}

export function declineCalorieRedistribution(date: string) {
  return apiClient.post<void>("/calorie-redistribution/decline", { date });
}
