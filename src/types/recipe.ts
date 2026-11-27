import type { Food } from "./food";

export type RecipeIngredient = {
  id: string;
  recipeId: string;
  foodId: string;
  food: Food;
  quantity: number;
};

export type Recipe = {
  id: string;
  userId: string;
  name: string;
  yieldWeight: number;
  servings: number;
  foodId: string;
  food: Food;
  ingredients: RecipeIngredient[];
  createdAt: string;
};
