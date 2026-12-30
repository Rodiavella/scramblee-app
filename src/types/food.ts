export type FoodSource = "TACO" | "CUSTOM" | "RECIPE";
export type FoodUnit = "GRAM" | "MILLILITER" | "SERVING";
export type BarcodeType = "EAN_13" | "EAN_8" | "UPC_A" | "UPC_E" | "OTHER";

export type FoodPortion = {
  id: string;
  foodId: string;
  label: string;
  gramsEquivalent: number;
};

export type Food = {
  id: string;
  name: string;
  brand: string | null;
  source: FoodSource;
  baseUnit: FoodUnit;
  portionWeight: number;
  calories: number;
  protein: number;
  carbs: number;
  sugars: number | null;
  addedSugars: number | null;
  fat: number;
  saturatedFat: number | null;
  transFat: number | null;
  fiber: number | null;
  sodium: number | null;
  barcode: string | null;
  barcodeType: BarcodeType | null;
  createdByUserId: string | null;
  portions: FoodPortion[];
};
