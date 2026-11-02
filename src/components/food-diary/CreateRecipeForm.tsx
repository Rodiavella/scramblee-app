import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Minus, Plus, X } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { ApiError } from "@/api/client";
import { createRecipe } from "@/api/recipes";
import { useLocale } from "@/i18n";
import { parseDecimalInput, sanitizeDecimalInput } from "@/lib/decimal-input";
import { calculateNutritionForQuantity, foodUnitAbbr, sumNutrition } from "@/lib/nutrition";
import { generateTempId } from "@/lib/temp-id";
import { colors } from "@/theme/colors";
import type { Food } from "@/types/food";

export type PendingIngredient = { tempId: string; food: Food; quantity: number };

export function newPendingIngredient(food: Food, quantity: number): PendingIngredient {
  return { tempId: generateTempId(), food, quantity };
}

const MIN_SERVINGS = 1;
const MAX_SERVINGS = 20;

type CreateRecipeFormProps = {
  initialName: string;
  ingredients: PendingIngredient[];
  onAddIngredientClick: () => void;
  onRemoveIngredient: (tempId: string) => void;
  onCreated: (food: Food) => void;
  onCancel: () => void;
};

/** Ported from fitmate-frontend's components/food-diary/create-recipe-form.tsx. */
export function CreateRecipeForm({
  initialName,
  ingredients,
  onAddIngredientClick,
  onRemoveIngredient,
  onCreated,
  onCancel,
}: CreateRecipeFormProps) {
  const { t } = useLocale();
  const [name, setName] = useState(initialName);
  const [servings, setServings] = useState(1);
  const [yieldWeight, setYieldWeight] = useState("");

  const mutation = useMutation({
    mutationFn: createRecipe,
    onSuccess: (recipe) => onCreated(recipe.food),
  });

  const yieldWeightNumber = parseDecimalInput(yieldWeight) || 0;

  const totals = sumNutrition(
    ingredients.map((item) => calculateNutritionForQuantity(item.food, item.quantity)),
  );
  const perServing = {
    calories: Math.round(totals.calories / servings),
    protein: Math.round((totals.protein / servings) * 10) / 10,
    carbs: Math.round((totals.carbs / servings) * 10) / 10,
    fat: Math.round((totals.fat / servings) * 10) / 10,
  };

  const canSubmit = name.trim().length > 0 && ingredients.length > 0;

  function handleSubmit() {
    if (!canSubmit) return;
    mutation.mutate({
      name: name.trim(),
      servings,
      yieldWeight: yieldWeightNumber > 0 ? yieldWeightNumber : undefined,
      portionLabel: t("createRecipe.servingPortionLabel"),
      ingredients: ingredients.map((item) => ({ foodId: item.food.id, quantity: item.quantity })),
    });
  }

  return (
    <View className="gap-4">
      <AppText variant="bodySm" color="mutedForeground">
        {t("createRecipe.disclaimer")}
      </AppText>

      {mutation.error && (
        <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
          {mutation.error instanceof ApiError ? mutation.error.message : t("createRecipe.genericError")}
        </AppText>
      )}

      <TextField label={t("createRecipe.nameLabel")} value={name} onChangeText={setName} />

      <View className="gap-2">
        <AppText variant="label">{t("createRecipe.ingredients", { count: String(ingredients.length) })}</AppText>
        {ingredients.length > 0 && (
          <View className="gap-1.5">
            {ingredients.map((item) => {
              const nutrition = calculateNutritionForQuantity(item.food, item.quantity);
              return (
                <View key={item.tempId} className="flex-row items-center justify-between gap-2 rounded-md bg-muted p-2">
                  <AppText variant="bodySm" numberOfLines={1} className="min-w-0 flex-1">
                    {item.food.name} · {item.quantity}
                    {foodUnitAbbr(item.food.baseUnit)}
                  </AppText>
                  <View className="flex-row shrink-0 items-center gap-2">
                    <AppText variant="bodySm" color="mutedForeground">
                      {nutrition.calories} kcal
                    </AppText>
                    <Pressable
                      accessibilityLabel={t("createRecipe.removeAria")}
                      onPress={() => onRemoveIngredient(item.tempId)}
                      className="p-1"
                    >
                      <X size={14} color={colors.mutedForeground} />
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        )}
        <Button
          label={t("createRecipe.addIngredientButton")}
          variant="secondary"
          size="sm"
          className="self-start"
          onPress={onAddIngredientClick}
        />
      </View>

      <View className="items-center gap-2">
        <AppText variant="label">{t("createRecipe.servingsLabel")}</AppText>
        <View className="flex-row items-center gap-4">
          <Pressable
            accessibilityLabel={t("createRecipe.servingsDecreaseAria")}
            disabled={servings <= MIN_SERVINGS}
            onPress={() => setServings((value) => Math.max(MIN_SERVINGS, value - 1))}
            className="size-9 items-center justify-center rounded-full bg-muted"
            style={{ opacity: servings <= MIN_SERVINGS ? 0.4 : 1 }}
          >
            <Minus size={16} color={colors.foreground} />
          </Pressable>
          <AppText variant="numberLg">{servings}</AppText>
          <Pressable
            accessibilityLabel={t("createRecipe.servingsIncreaseAria")}
            disabled={servings >= MAX_SERVINGS}
            onPress={() => setServings((value) => Math.min(MAX_SERVINGS, value + 1))}
            className="size-9 items-center justify-center rounded-full bg-muted"
            style={{ opacity: servings >= MAX_SERVINGS ? 0.4 : 1 }}
          >
            <Plus size={16} color={colors.foreground} />
          </Pressable>
        </View>
      </View>

      <View className="gap-1">
        <TextField
          label={t("createRecipe.yieldLabel")}
          keyboardType="decimal-pad"
          value={yieldWeight}
          onChangeText={(text) => {
            const next = sanitizeDecimalInput(text);
            if (next !== null) setYieldWeight(next);
          }}
        />
        <AppText variant="caption" color="mutedForeground">
          {t("createRecipe.yieldHint")}
        </AppText>
      </View>

      {ingredients.length > 0 && (
        <View className="gap-2 rounded-lg bg-muted p-3">
          <View className="items-center gap-1">
            <AppText variant="caption" color="mutedForeground">
              {t("createRecipe.perServing")}
            </AppText>
            <AppText variant="headingLg">{perServing.calories} kcal</AppText>
            <View className="flex-row gap-3">
              <AppText variant="caption" color="macroProtein">
                {perServing.protein}g
              </AppText>
              <AppText variant="caption" color="macroCarbs">
                {perServing.carbs}g
              </AppText>
              <AppText variant="caption" color="macroFat">
                {perServing.fat}g
              </AppText>
            </View>
          </View>
          <AppText variant="caption" color="mutedForeground" style={{ textAlign: "center" }}>
            {t("createRecipe.wholeRecipe", { calories: String(Math.round(totals.calories)) })}
          </AppText>
        </View>
      )}

      <View className="flex-row gap-2">
        <Button label={t("createRecipe.cancel")} variant="secondary" className="flex-1" onPress={onCancel} />
        <Button
          label={mutation.isPending ? t("createRecipe.creating") : t("createRecipe.create")}
          className="flex-1"
          disabled={!canSubmit || mutation.isPending}
          onPress={handleSubmit}
        />
      </View>
    </View>
  );
}
