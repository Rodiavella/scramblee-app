export type FoodLog = {
  id: string;
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  food: { name: string };
};
