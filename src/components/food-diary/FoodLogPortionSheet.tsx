import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Pencil } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { DropdownSelect } from "@/components/ui/DropdownSelect";
import { MacroDot } from "@/components/ui/MacroDot";
import { ApiError } from "@/api/client";
import {
  createFoodLog,
  deleteFoodLog,
  updateFoodLog,
  type CreateFoodLogPayload,
} from "@/api/foodLogs";
import { useAuth } from "@/auth/AuthContext";
import { useLocale } from "@/i18n";
import {
  dateForHour,
  naiveDateTimeDay,
  naiveDateTimeHour,
  toNaiveIsoString,
} from "@/lib/date-utils";
import { DECIMAL_SEPARATOR, parseDecimalInput, sanitizeDecimalInput } from "@/lib/decimal-input";
import { formatNumber } from "@/lib/format-number";
import {
  calculateNutritionForQuantity,
  foodSourceLabel,
  foodUnitAbbr,
  formatFoodAmount,
  formatLoggedQuantity,
} from "@/lib/nutrition";
import type { TranslationKey } from "@/i18n/translate";
import type { Macro } from "@/lib/macros";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import type { Food } from "@/types/food";
import type { FoodLog } from "@/types/foodLog";
import type { Nutrition } from "@/lib/nutrition";

const MAX_QUANTITY_BASE_UNITS = 5000;

const MACRO_FILL_COLOR: Record<Macro, string> = {
  protein: colors.macroProtein,
  carbs: colors.macroCarbs,
  fat: colors.macroFat,
};

type UnitOption = { key: string; label: string; unitsPerBase: number };

function buildUnitOptions(food: Food, t: (key: TranslationKey) => string): UnitOption[] {
  const baseLabel = foodUnitAbbr(food.baseUnit, t);
  if (food.baseUnit === "SERVING") {
    return [{ key: "base", label: baseLabel, unitsPerBase: 1 }];
  }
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

type BaseProps = {
  food: Food;
  calorieGoal: number;
  macroGoals: { protein: number; carbs: number; fat: number };
  dayTotalsExcluding: Nutrition;
  onEditFood?: (food: Food) => void;
};

type AddModeProps = BaseProps & {
  mode: "add";
  day: Date;
  hour: number;
  onAdded: (log: FoodLog) => void;
};

type EditModeProps = BaseProps & {
  mode: "edit";
  log: FoodLog;
  onSaved: (log: FoodLog) => void;
  onRemoved: (log: FoodLog) => void;
};

type FoodLogPortionSheetProps = AddModeProps | EditModeProps;

function isEditProps(props: FoodLogPortionSheetProps): props is EditModeProps {
  return props.mode === "edit";
}

export function FoodLogPortionSheet(props: FoodLogPortionSheetProps) {
  const { food, calorieGoal, macroGoals, dayTotalsExcluding, onEditFood } = props;
  const { t } = useLocale();
  const { user } = useAuth();
  const unitOptions = buildUnitOptions(food, t);
  const sourceLabel = foodSourceLabel(food, user?.id, t);

  const initialUnitKey = isEditProps(props)
    ? props.log.portionId ?? "base"
    : food.portions.length > 0
      ? food.portions[0].id
      : "base";
  const initialQuantityNumber = isEditProps(props)
    ? props.log.portionId != null
      ? props.log.portionQuantity ?? 1
      : props.log.quantity
    : food.portions.length > 0 || food.baseUnit === "SERVING"
      ? 1
      : 100;
  // Edit mode has no hour picker of its own -- keep the log's current
  // hour, instead of silently moving it to midnight on every save.
  const hour = isEditProps(props) ? naiveDateTimeHour(props.log.date) : props.hour;

  const [unitKey, setUnitKey] = useState(initialUnitKey);
  const [quantityInput, setQuantityInput] = useState(toInputValue(initialQuantityNumber));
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

  const beforeDescription = isEditProps(props)
    ? `${formatLoggedQuantity(
        props.log.quantity,
        food.baseUnit,
        t,
        props.log.portion,
        props.log.portionQuantity,
      )} · ${formatNumber(props.log.calories)} kcal`
    : null;

  const hasChanges =
    !isEditProps(props) ||
    unitKey !== initialUnitKey ||
    quantityNumber !== initialQuantityNumber;

  function buildPayload(): CreateFoodLogPayload {
    const day = isEditProps(props) ? naiveDateTimeDay(props.log.date) : props.day;
    const date = toNaiveIsoString(dateForHour(day, hour));
    if (isPortionUnit) {
      return { foodId: food.id, date, portionId: selectedUnit.key, portionQuantity: quantityNumber };
    }
    return { foodId: food.id, date, quantity: quantityBaseUnits };
  }

  function handleMutationError(mutationError: unknown) {
    setError(mutationError instanceof ApiError ? mutationError.message : t("foodLog.genericError"));
  }

  const addMutation = useMutation({
    mutationFn: createFoodLog,
    onSuccess: (log) => {
      if (!isEditProps(props)) props.onAdded(log);
    },
    onError: handleMutationError,
  });

  const saveMutation = useMutation({
    mutationFn: (payload: CreateFoodLogPayload) =>
      isEditProps(props)
        ? updateFoodLog(props.log.id, payload)
        : Promise.reject(new Error("not in edit mode")),
    onSuccess: (log) => {
      if (isEditProps(props)) props.onSaved(log);
    },
    onError: handleMutationError,
  });

  const removeMutation = useMutation({
    mutationFn: () =>
      isEditProps(props) ? deleteFoodLog(props.log.id) : Promise.reject(new Error("not in edit mode")),
    onSuccess: () => {
      if (isEditProps(props)) props.onRemoved(props.log);
    },
    onError: handleMutationError,
  });

  function handlePrimaryAction() {
    if (validationError) return;
    if (isEditProps(props)) {
      saveMutation.mutate(buildPayload());
    } else {
      addMutation.mutate(buildPayload());
    }
  }

  return (
    <View className="gap-4">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1 gap-0.5">
          <AppText variant="headingMd">{food.name}</AppText>
          {sourceLabel && (
            <AppText variant="caption" color="mutedForeground">
              {sourceLabel}
            </AppText>
          )}
          {food.barcode && (
            <AppText variant="caption" color="mutedForeground">
              {t("foodLog.barcodeValue", { code: food.barcode })}
            </AppText>
          )}
        </View>
        {food.source === "CUSTOM" && onEditFood && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("common.edit")}
            onPress={() => onEditFood(food)}
            className="size-8 shrink-0 items-center justify-center"
          >
            <Pencil size={16} color={colors.mutedForeground} />
          </Pressable>
        )}
      </View>

      <View className="gap-2">
        <AppText variant="caption" color="mutedForeground" style={{ fontFamily: fontFamily.bold }}>
          {t("foodLog.quantityLabel")}
        </AppText>
        <View className="flex-row items-start gap-2">
          <View className="flex-1">
            <TextField
              keyboardType="decimal-pad"
              value={quantityInput}
              onChangeText={(text) => {
                const next = sanitizeDecimalInput(text);
                if (next !== null) setQuantityInput(next);
              }}
              invalid={validationError != null}
            />
          </View>
          <View className="w-28">
            <DropdownSelect
              value={selectedUnit.key}
              options={unitOptions.map((option) => ({ value: option.key, label: option.label }))}
              onSelect={handleUnitChange}
              accessibilityLabel={t("foodLog.quantityLabel")}
            />
          </View>
        </View>
        {validationError && (
          <AppText variant="caption" color="destructive">
            {validationError}
          </AppText>
        )}

        {isPortionUnit && (
          <AppText variant="caption" color="mutedForeground">
            {t("foodLog.equalsCaption", {
              amount: formatFoodAmount(quantityBaseUnits, food.baseUnit, t),
            })}
          </AppText>
        )}
      </View>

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

        {isEditProps(props) ? (
          <AppText variant="caption" color="mutedForeground" className="border-t border-border pt-2">
            {t("foodLog.beforeLabel", { description: beforeDescription ?? "" })}
          </AppText>
        ) : (
          remainingAfter != null && (
            <AppText variant="caption" color="mutedForeground" className="border-t border-border pt-2">
              {remainingAfter >= 0
                ? t("foodLog.afterThisRemaining", { amount: formatNumber(remainingAfter) })
                : t("foodLog.afterThisOver", { amount: formatNumber(-remainingAfter) })}
            </AppText>
          )
        )}
      </View>

      {error && (
        <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
          {error}
        </AppText>
      )}

      {isEditProps(props) ? (
        <View className="flex-row items-center gap-3">
          <Button
            label={t("common.remove")}
            variant="destructive"
            disabled={removeMutation.isPending}
            onPress={() => removeMutation.mutate()}
          />
          <View className="flex-1">
            <Button
              label={t("common.save")}
              disabled={!!validationError || !hasChanges || saveMutation.isPending}
              onPress={handlePrimaryAction}
            />
          </View>
        </View>
      ) : (
        <Button
          label={t("foodLog.addAt", { hour: String(hour).padStart(2, "0") })}
          disabled={!!validationError || addMutation.isPending}
          onPress={handlePrimaryAction}
        />
      )}
    </View>
  );
}
