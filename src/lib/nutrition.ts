import type { TranslationKey } from "@/i18n/translate";
import type { Food, FoodUnit } from "@/types/food";
import type { FoodLog } from "@/types/foodLog";

export type Nutrition = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

export function foodUnitAbbr(unit: FoodUnit): string {
  return unit === "MILLILITER" ? "mL" : "g";
}

export function foodSourceLabel(
  food: Pick<Food, "source" | "brand">,
  t: (key: TranslationKey) => string,
): string {
  if (food.source === "TACO") return t("foodSource.taco");
  if (food.source === "RECIPE") return t("foodSource.recipe");
  if (food.brand) return food.brand;
  return t("foodSource.customUnbranded");
}

export function formatPortionCount(value: number): string {
  return Number(value.toFixed(2)).toString();
}

export function calculateNutritionForQuantity(
  food: Food,
  quantity: number,
): Nutrition {
  const factor = quantity / food.portionWeight;
  return {
    calories: Math.round(food.calories * factor),
    protein: Math.round(food.protein * factor * 10) / 10,
    carbs: Math.round(food.carbs * factor * 10) / 10,
    fat: Math.round(food.fat * factor * 10) / 10,
  };
}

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
