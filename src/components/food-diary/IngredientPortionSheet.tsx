import { useState } from "react";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { useLocale } from "@/i18n";
import { parseDecimalInput, sanitizeDecimalInput } from "@/lib/decimal-input";
import { calculateNutritionForQuantity, foodSourceLabel, foodUnitAbbr, formatPortionCount } from "@/lib/nutrition";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import type { Food } from "@/types/food";

/**
 * Ported from fitmate-frontend's food-diary/log/page.tsx PortionPicker +
 * PortionSheetBody — the simpler quantity/unit picker used when adding an
 * ingredient to a recipe (no calorie/macro goals, no kg/L option — just
 * the food's base unit and its named portions, matching the web exactly).
 */
export function IngredientPortionSheet({
  food,
  ctaLabel,
  onConfirm,
}: {
  food: Food;
  ctaLabel: string;
  onConfirm: (quantityGrams: number) => void;
}) {
  const { t } = useLocale();
  const [quantity, setQuantity] = useState("100");
  const [unitKey, setUnitKey] = useState("grams");

  const selectedPortion = food.portions.find((portion) => portion.id === unitKey) ?? null;
  const quantityNumber = parseDecimalInput(quantity) || 0;
  const quantityGrams = selectedPortion ? quantityNumber * selectedPortion.gramsEquivalent : quantityNumber;
  const preview = calculateNutritionForQuantity(food, quantityGrams);

  return (
    <View className="gap-4">
      <View>
        <AppText variant="headingMd">{food.name}</AppText>
        <AppText variant="caption" color="mutedForeground">
          {foodSourceLabel(food, t)}
        </AppText>
      </View>

      <View className="gap-2">
        <TextField
          keyboardType="decimal-pad"
          value={quantity}
          onChangeText={(text) => {
            const next = sanitizeDecimalInput(text);
            if (next !== null) setQuantity(next);
          }}
          style={{ textAlign: "center" }}
        />
        <View className="flex-row flex-wrap gap-2">
          {[{ key: "grams", label: foodUnitAbbr(food.baseUnit) }, ...food.portions.map((p) => ({ key: p.id, label: p.label }))].map(
            (option) => {
              const active = option.key === unitKey;
              return (
                <Pressable
                  key={option.key}
                  onPress={() => setUnitKey(option.key)}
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
            },
          )}
        </View>
      </View>

      <View className="flex-row items-center justify-between rounded-md bg-card p-3">
        <AppText variant="numberXl">{preview.calories} kcal</AppText>
        <View className="flex-row gap-3">
          <AppText variant="caption" color="mutedForeground">
            P {formatPortionCount(preview.protein)}g
          </AppText>
          <AppText variant="caption" color="mutedForeground">
            C {formatPortionCount(preview.carbs)}g
          </AppText>
          <AppText variant="caption" color="mutedForeground">
            G {formatPortionCount(preview.fat)}g
          </AppText>
        </View>
      </View>

      <Button label={ctaLabel} disabled={quantityNumber <= 0} onPress={() => onConfirm(quantityGrams)} />
    </View>
  );
}
