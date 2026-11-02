import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { MacroDot } from "@/components/ui/MacroDot";
import { ApiError } from "@/api/client";
import { createFoodLog, type CreateFoodLogPayload } from "@/api/foodLogs";
import { useLocale } from "@/i18n";
import { dateForHour, toNaiveIsoString } from "@/lib/date-utils";
import { DECIMAL_SEPARATOR, parseDecimalInput, sanitizeDecimalInput } from "@/lib/decimal-input";
import { formatNumber } from "@/lib/format-number";
import {
  calculateNutritionForQuantity,
  foodSourceLabel,
  foodUnitAbbr,
  formatPortionCount,
} from "@/lib/nutrition";
import type { Macro } from "@/lib/macros";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import type { Food } from "@/types/food";
import type { FoodLog } from "@/types/foodLog";
import type { Nutrition } from "@/lib/nutrition";

const MAX_QUANTITY_BASE_UNITS = 5000;
const QUANTITY_SHORTCUTS = [
  { value: 0.5, label: "½" },
  { value: 1, label: "1" },
  { value: 1.5, label: "1½" },
  { value: 2, label: "2" },
];

const MACRO_FILL_COLOR: Record<Macro, string> = {
  protein: colors.macroProtein,
  carbs: colors.macroCarbs,
  fat: colors.macroFat,
};

type UnitOption = { key: string; label: string; unitsPerBase: number };

function buildUnitOptions(food: Food): UnitOption[] {
  const baseLabel = foodUnitAbbr(food.baseUnit);
  const bigLabel = food.baseUnit === "MILLILITER" ? "L" : "kg";
  const options: UnitOption[] = [
    { key: "base", label: baseLabel, unitsPerBase: 1 },
    { key: "kilo", label: bigLabel, unitsPerBase: 1000 },
  ];
  for (const portion of food.portions) {
    options.push({ key: portion.id, label: portion.label, unitsPerBase: portion.gramsEquivalent });
  }
  return options;
}

function toInputValue(value: number): string {
  return String(Math.round(value * 100) / 100).replace(".", DECIMAL_SEPARATOR);
}

function formatMacroGrams(value: number): string {
  return value.toFixed(1).replace(".", DECIMAL_SEPARATOR);
}

type LogPortionSheetProps = {
  food: Food;
  day: Date;
  hour: number;
  calorieGoal: number;
  macroGoals: { protein: number; carbs: number; fat: number };
  dayTotalsExcluding: Nutrition;
  onAdded: (log: FoodLog) => void;
};

/**
 * Trimmed to "add" mode only (fitmate-frontend's FoodLogPortionSheet also
 * has an "edit" mode — editing/removing an already-logged item is out of
 * scope on mobile for now, same as HourRow's tap-to-edit).
 *
 * Unit selection differs from the web by necessity: the web uses a native
 * <select>; there's no equivalent picker component installed on mobile
 * yet, so units render as a wrapped row of chips instead — same
 * interaction language already used below for the ½/1/1½/2 shortcuts.
 */
export function LogPortionSheet({
  food,
  day,
  hour,
  calorieGoal,
  macroGoals,
  dayTotalsExcluding,
  onAdded,
}: LogPortionSheetProps) {
  const { t } = useLocale();
  const unitOptions = buildUnitOptions(food);

  const [unitKey, setUnitKey] = useState(
    food.portions.length > 0 ? food.portions[0].id : "base",
  );
  const [quantityInput, setQuantityInput] = useState(
    toInputValue(food.portions.length > 0 ? 1 : 100),
  );
  const [error, setError] = useState<string | null>(null);

  const selectedUnit = unitOptions.find((option) => option.key === unitKey) ?? unitOptions[0];
  const isPortionUnit = selectedUnit.key !== "base" && selectedUnit.key !== "kilo";
  const quantityNumber = parseDecimalInput(quantityInput) || 0;
  const quantityBaseUnits = quantityNumber * selectedUnit.unitsPerBase;

  function handleUnitChange(nextKey: string) {
    const nextUnit = unitOptions.find((option) => option.key === nextKey);
    if (!nextUnit) return;
    const nextIsPortionUnit = nextUnit.key !== "base" && nextUnit.key !== "kilo";
    setUnitKey(nextKey);
    if (isPortionUnit && nextIsPortionUnit) return;
    setQuantityInput(toInputValue(quantityBaseUnits / nextUnit.unitsPerBase));
  }

  const validationError =
    quantityNumber <= 0
      ? t("foodLog.quantityRequired")
      : quantityBaseUnits > MAX_QUANTITY_BASE_UNITS
        ? t("foodLog.quantityTooHigh")
        : null;

  const preview = calculateNutritionForQuantity(food, quantityBaseUnits);
  const caloriesPercent = calorieGoal > 0 ? Math.round((preview.calories / calorieGoal) * 100) : null;

  const macros: { key: Macro; value: number; goal: number }[] = [
    { key: "protein", value: preview.protein, goal: macroGoals.protein },
    { key: "carbs", value: preview.carbs, goal: macroGoals.carbs },
    { key: "fat", value: preview.fat, goal: macroGoals.fat },
  ];

  const remainingAfter =
    calorieGoal > 0 ? calorieGoal - (dayTotalsExcluding.calories + preview.calories) : null;

  function buildPayload(): CreateFoodLogPayload {
    const date = toNaiveIsoString(dateForHour(day, hour));
    if (isPortionUnit) {
      return { foodId: food.id, date, portionId: selectedUnit.key, portionQuantity: quantityNumber };
    }
    return { foodId: food.id, date, quantity: quantityBaseUnits };
  }

  const addMutation = useMutation({
    mutationFn: createFoodLog,
    onSuccess: onAdded,
    onError: (mutationError) => {
      setError(mutationError instanceof ApiError ? mutationError.message : t("foodLog.genericError"));
    },
  });

  return (
    <View className="gap-4">
      <View>
        <AppText variant="headingMd">{food.name}</AppText>
        <AppText variant="caption" color="mutedForeground">
          {foodSourceLabel(food, t)}
        </AppText>
      </View>

      <View className="gap-2">
        <AppText variant="caption" color="mutedForeground" style={{ fontFamily: fontFamily.bold }}>
          {t("foodLog.quantityLabel")}
        </AppText>
        <TextField
          keyboardType="decimal-pad"
          value={quantityInput}
          onChangeText={(text) => {
            const next = sanitizeDecimalInput(text);
            if (next !== null) setQuantityInput(next);
          }}
          error={validationError ?? undefined}
          style={{ textAlign: "center" }}
        />

        <View className="flex-row flex-wrap gap-2">
          {unitOptions.map((option) => {
            const active = option.key === unitKey;
            return (
              <Pressable
                key={option.key}
                onPress={() => handleUnitChange(option.key)}
                className="rounded-full px-3 py-1.5"
                style={{ backgroundColor: active ? colors.foreground : colors.muted }}
              >
                <AppText
                  variant="label"
                  style={{
                    fontFamily: fontFamily.bold,
                    color: active ? colors.background : colors.foreground,
                  }}
                >
                  {option.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        {isPortionUnit && (
          <AppText variant="caption" color="mutedForeground">
            {t("foodLog.equalsCaption", {
              amount: `${formatPortionCount(quantityBaseUnits)}${foodUnitAbbr(food.baseUnit)}`,
            })}
          </AppText>
        )}
      </View>

      {isPortionUnit && (
        <View className="flex-row gap-2">
          {QUANTITY_SHORTCUTS.map(({ value, label }) => {
            const active = Math.abs(quantityNumber - value) < 0.001;
            return (
              <Pressable
                key={value}
                onPress={() => setQuantityInput(toInputValue(value))}
                className="flex-1 items-center rounded-full py-1.5"
                style={{ backgroundColor: active ? colors.foreground : colors.muted }}
              >
                <AppText
                  variant="label"
                  style={{
                    fontFamily: fontFamily.bold,
                    color: active ? colors.background : colors.foreground,
                  }}
                >
                  {label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      )}

      <View className="gap-3 rounded-md bg-muted p-3">
        <View className="flex-row items-baseline justify-between gap-3">
          <AppText variant="numberXl">{formatNumber(preview.calories)} kcal</AppText>
          {caloriesPercent != null && (
            <AppText variant="caption" color="mutedForeground">
              {t("foodLog.percentOfGoal", { percent: String(caloriesPercent) })}
            </AppText>
          )}
        </View>

        <View className="flex-row gap-2">
          {macros.map(({ key, value, goal }) => (
            <View key={key} className="flex-1 gap-1">
              <View className="flex-row items-center gap-1">
                <MacroDot macro={key} />
                <AppText variant="caption" color="mutedForeground">
                  {t(`dashboard.macros.${key}`)}
                </AppText>
              </View>
              <AppText variant="numberMd">{formatMacroGrams(value)}g</AppText>
              <View className="h-1 w-full overflow-hidden rounded-full bg-card">
                <View
                  style={{
                    height: "100%",
                    borderRadius: 999,
                    width: `${goal > 0 ? Math.min((value / goal) * 100, 100) : 0}%`,
                    backgroundColor: MACRO_FILL_COLOR[key],
                  }}
                />
              </View>
            </View>
          ))}
        </View>

        {remainingAfter != null && (
          <AppText variant="caption" color="mutedForeground" className="border-t border-border pt-2">
            {remainingAfter >= 0
              ? t("foodLog.afterThisRemaining", { amount: formatNumber(remainingAfter) })
              : t("foodLog.afterThisOver", { amount: formatNumber(-remainingAfter) })}
          </AppText>
        )}
      </View>

      {error && (
        <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
          {error}
        </AppText>
      )}

      <Button
        label={t("foodLog.addAt", { hour: String(hour).padStart(2, "0") })}
        disabled={!!validationError || addMutation.isPending}
        onPress={() => {
          if (validationError) return;
          addMutation.mutate(buildPayload());
        }}
      />
    </View>
  );
}
