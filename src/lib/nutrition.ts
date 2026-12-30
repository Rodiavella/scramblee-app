import type { TranslationKey } from "@/i18n/translate";
import type { Food, FoodPortion, FoodUnit } from "@/types/food";
import type { FoodLog } from "@/types/foodLog";

export type Nutrition = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

export function foodUnitAbbr(unit: FoodUnit, t: (key: TranslationKey) => string): string {
  if (unit === "SERVING") return t("foodUnit.servingOne");
  return unit === "MILLILITER" ? "mL" : "g";
}

export function formatFoodAmount(
  quantity: number,
  unit: FoodUnit,
  t: (key: TranslationKey) => string,
): string {
  if (unit === "SERVING") {
    return `${formatPortionCount(quantity)} ${t(quantity === 1 ? "foodUnit.servingOne" : "foodUnit.servingOther")}`;
  }
  return `${formatPortionCount(quantity)}${foodUnitAbbr(unit, t)}`;
}

export function foodSourceLabel(
  food: Pick<Food, "source" | "brand" | "createdByUserId">,
  currentUserId: string | null | undefined,
  t: (key: TranslationKey) => string,
): string | null {
  if (food.source === "TACO") return t("foodSource.taco");
  if (food.source === "RECIPE") return t("foodSource.recipe");
  if (food.brand) return food.brand;
  return food.createdByUserId === currentUserId ? t("foodSource.mine") : null;
}

export function formatPortionCount(value: number): string {
  return Number(value.toFixed(2)).toString();
}

export function formatLoggedQuantity(
  quantity: number,
  unit: FoodUnit,
  t: (key: TranslationKey) => string,
  portion?: FoodPortion | null,
  portionQuantity?: number | null,
): string {
  const gramsText = formatFoodAmount(quantity, unit, t);
  if (portion && portionQuantity != null) {
    return `${formatPortionCount(portionQuantity)} ${portion.label} (${gramsText})`;
  }
  return gramsText;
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

export function nutritionFromLog(log: FoodLog): Nutrition {
  return {
    calories: log.calories,
    protein: log.protein,
    carbs: log.carbs,
    fat: log.fat,
  };
}

export function compareFoodLogOrder(a: FoodLog, b: FoodLog): number {
  if (a.order !== b.order) return a.order - b.order;
  return new Date(a.date).getTime() - new Date(b.date).getTime();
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
