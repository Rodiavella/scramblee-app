import type { BarcodeType, Food, FoodUnit } from "@/types/food";
import { apiClient } from "./client";

export function searchFoods(search: string) {
  const params = new URLSearchParams({ take: "20" });
  if (search) params.set("search", search);
  return apiClient.get<Food[]>(`/foods?${params.toString()}`);
}

export function getFoodByBarcode(barcode: string) {
  return apiClient.get<Food | null>(
    `/foods/by-barcode/${encodeURIComponent(barcode)}`,
  );
}

export function getRecentFoods(hour?: number) {
  const params = new URLSearchParams();
  if (hour != null) params.set("hour", String(hour));
  const query = params.toString();
  return apiClient.get<Food[]>(`/foods/recent${query ? `?${query}` : ""}`);
}

export type FoodDuplicatesQuery = {
  name: string;
  brand?: string;
  portionWeight?: number;
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
};

export function getFoodDuplicates(query: FoodDuplicatesQuery) {
  const params = new URLSearchParams({ name: query.name });
  if (query.brand) params.set("brand", query.brand);
  if (query.portionWeight != null) {
    params.set("portionWeight", String(query.portionWeight));
  }
  if (query.calories != null) params.set("calories", String(query.calories));
  if (query.protein != null) params.set("protein", String(query.protein));
  if (query.carbs != null) params.set("carbs", String(query.carbs));
  if (query.fat != null) params.set("fat", String(query.fat));
  return apiClient.get<Food[]>(`/foods/duplicates?${params.toString()}`);
}

export type CreateFoodPortionPayload = {
  label: string;
  gramsEquivalent: number;
};

export type CreateFoodPayload = {
  name: string;
  brand?: string;
  baseUnit: FoodUnit;
  portionWeight: number;
  calories: number;
  protein: number;
  carbs: number;
  sugars?: number;
  addedSugars?: number;
  fat: number;
  saturatedFat?: number;
  transFat?: number;
  fiber?: number;
  sodium?: number;
  portions?: CreateFoodPortionPayload[];
  barcode?: string;
  barcodeType?: BarcodeType;
};

export function createFood(payload: CreateFoodPayload) {
  return apiClient.post<Food>("/foods", payload);
}

export type UpdateFoodPayload = Partial<CreateFoodPayload>;

export function updateFood(id: string, payload: UpdateFoodPayload) {
  return apiClient.patch<Food>(`/foods/${id}`, payload);
}
