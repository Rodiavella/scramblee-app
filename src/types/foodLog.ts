/** Trimmed to the fields the dashboard and food diary read client-side —
 * the nutrition snapshot for summing totals, plus the food's name for the
 * diary's per-hour item list. */
export type FoodLog = {
  id: string;
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  food: { name: string };
};
