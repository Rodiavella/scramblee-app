import type { Food } from "./food";

/** Trimmed to the fields the create-recipe flow reads back. */
export type Recipe = {
  id: string;
  food: Food;
};
