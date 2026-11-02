import type { FoodLog } from "@/types/foodLog";

export type Nutrition = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

/** The log already carries its own nutrition snapshot (see
 * PROJECT_CONTEXT.md "Snapshot de nutrição no log do diário") — never
 * recompute it from the food's current values here. */
export function nutritionFromLog(log: FoodLog): Nutrition {
  return {
    calories: log.calories,
    protein: log.protein,
    carbs: log.carbs,
    fat: log.fat,
  };
}

export function sumNutrition(items: Nutrition[]): Nutrition {
  return items.reduce(
    (acc, item) => ({
      calories: acc.calories + item.calories,
      protein: acc.protein + item.protein,
      carbs: acc.carbs + item.carbs,
      fat: acc.fat + item.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
}
