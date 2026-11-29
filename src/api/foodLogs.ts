import type { FoodLog } from "@/types/foodLog";
import { apiClient } from "./client";

export function getFoodLogsByRange(from: string, to: string) {
  const params = new URLSearchParams({ from, to });
  return apiClient.get<FoodLog[]>(`/food-logs?${params.toString()}`);
}

export type FoodLogQuantityPayload = {
  quantity?: number;
  portionId?: string;
  portionQuantity?: number;
};

export type CreateFoodLogPayload = FoodLogQuantityPayload & {
  foodId: string;
  date: string;
};

export function createFoodLog(payload: CreateFoodLogPayload) {
  return apiClient.post<FoodLog>("/food-logs", payload);
}

export type UpdateFoodLogPayload = FoodLogQuantityPayload & { date?: string };

export function updateFoodLog(id: string, payload: UpdateFoodLogPayload) {
  return apiClient.patch<FoodLog>(`/food-logs/${id}`, payload);
}

export function deleteFoodLog(id: string) {
  return apiClient.delete<void>(`/food-logs/${id}`);
}

export function reorderFoodLogs(order: string[]) {
  return apiClient.patch<void>("/food-logs/reorder", { order });
}
