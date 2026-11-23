import type {
  ActiveCalorieRedistribution,
  CalorieRedistributionSuggestion,
} from "@/types/calorieRedistribution";
import { apiClient } from "./client";

export function getCalorieRedistributionSuggestion(daysToSpread?: number) {
  const params = new URLSearchParams();
  if (daysToSpread != null) params.set("daysToSpread", String(daysToSpread));
  const query = params.toString();
  return apiClient.get<CalorieRedistributionSuggestion>(
    `/calorie-redistribution/suggestion${query ? `?${query}` : ""}`,
  );
}

export function getActiveCalorieRedistribution(date: string) {
  const params = new URLSearchParams({ date });
  return apiClient.get<ActiveCalorieRedistribution>(
    `/calorie-redistribution/active?${params.toString()}`,
  );
}

export function createCalorieRedistribution(daysToSpread: number) {
  return apiClient.post<ActiveCalorieRedistribution>("/calorie-redistribution", {
    daysToSpread,
  });
}

export function cancelCalorieRedistribution(id: string) {
  return apiClient.delete<void>(`/calorie-redistribution/${id}`);
}
