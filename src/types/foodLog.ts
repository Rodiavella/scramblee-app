import type { Food, FoodPortion } from "./food";

export type FoodLog = {
  id: string;
  foodId: string;
  food: Food;
  quantity: number;
  portionId: string | null;
  portion: FoodPortion | null;
  portionQuantity: number | null;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  date: string;
  order: number;
};
