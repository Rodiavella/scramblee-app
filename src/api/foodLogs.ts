import type { FoodLog } from "@/types/foodLog";
import { apiClient } from "./client";

export function getFoodLogsByRange(from: string, to: string) {
  const params = new URLSearchParams({ from, to });
  return apiClient.get<FoodLog[]>(`/food-logs?${params.toString()}`);
}
