import type { FoodLog } from "@/types/foodLog";
import { apiClient } from "./client";

export function getFoodLogsByRange(from: string, to: string) {
  const params = new URLSearchParams({ from, to });
  return apiClient.get<FoodLog[]>(`/food-logs?${params.toString()}`);
}

export type CreateFoodLogPayload = {
  foodId: string;
  date: string;
  quantity?: number;
  portionId?: string;
  portionQuantity?: number;
};

export function createFoodLog(payload: CreateFoodLogPayload) {
  return apiClient.post<FoodLog>("/food-logs", payload);
}

export function deleteFoodLog(id: string) {
  return apiClient.delete<void>(`/food-logs/${id}`);
}
