import { z } from "zod";
import type { TranslationKey } from "@/i18n/translate";
import { parseDecimalInput } from "@/lib/decimal-input";

function nonNegativeField(message: string) {
  return z
    .string()
    .min(1, message)
    .transform(parseDecimalInput)
    .pipe(z.number().min(0, message));
}

function optionalNonNegativeField(message: string) {
  return z
    .string()
    .transform((value) => (value.trim() === "" ? undefined : parseDecimalInput(value)))
    .pipe(z.number().min(0, message).optional());
}

export function createFoodFormSchema(
  t: (key: TranslationKey) => string,
  hasBarcode = false,
) {
  const requireValidValue = t("createFood.schema.requireValidValue");
  return z
    .object({
      name: z.string().min(1, t("createFood.schema.requireName")),
      brand: z.string().optional(),
      baseUnit: z.enum(["GRAM", "MILLILITER", "SERVING"]),
      portionWeight: z
        .string()
        .min(1, t("createFood.schema.requirePortion"))
        .transform(parseDecimalInput)
        .pipe(z.number().positive(t("createFood.schema.requirePortion"))),
      calories: nonNegativeField(t("createFood.schema.requireCalories")),
      protein: nonNegativeField(t("createFood.schema.requireProtein")),
      carbs: nonNegativeField(t("createFood.schema.requireCarbs")),
      sugars: optionalNonNegativeField(requireValidValue),
      addedSugars: optionalNonNegativeField(requireValidValue),
      fat: nonNegativeField(t("createFood.schema.requireFat")),
      saturatedFat: optionalNonNegativeField(requireValidValue),
      transFat: optionalNonNegativeField(requireValidValue),
      fiber: optionalNonNegativeField(requireValidValue),
      sodium: optionalNonNegativeField(requireValidValue),
    })
    .refine((data) => data.sugars === undefined || data.sugars <= data.carbs, {
      message: t("createFood.schema.sugarsExceedCarbs"),
      path: ["sugars"],
    })
    .refine(
      (data) =>
        data.addedSugars === undefined ||
        data.sugars === undefined ||
        data.addedSugars <= data.sugars,
      {
        message: t("createFood.schema.addedSugarsExceedSugars"),
        path: ["addedSugars"],
      },
    )
    .refine(
      (data) => data.saturatedFat === undefined || data.saturatedFat <= data.fat,
      {
        message: t("createFood.schema.saturatedFatExceedsFat"),
        path: ["saturatedFat"],
      },
    )
    .refine((data) => data.transFat === undefined || data.transFat <= data.fat, {
      message: t("createFood.schema.transFatExceedsFat"),
      path: ["transFat"],
    })
    .refine((data) => !hasBarcode || (data.brand?.trim().length ?? 0) > 0, {
      message: t("createFood.schema.requireBrand"),
      path: ["brand"],
    });
}

export type CreateFoodFormInput = z.input<ReturnType<typeof createFoodFormSchema>>;
export type CreateFoodFormOutput = z.output<ReturnType<typeof createFoodFormSchema>>;
