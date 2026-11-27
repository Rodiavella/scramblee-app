import type { Recipe } from "@/types/recipe";
import { apiClient } from "./client";

export type CreateRecipePayload = {
  name: string;
  servings?: number;
  yieldWeight?: number;
  portionLabel?: string;
  ingredients: { foodId: string; quantity: number }[];
};

export function createRecipe(payload: CreateRecipePayload) {
  return apiClient.post<Recipe>("/recipes", payload);
}

export function getRecipes() {
  return apiClient.get<Recipe[]>("/recipes");
}
