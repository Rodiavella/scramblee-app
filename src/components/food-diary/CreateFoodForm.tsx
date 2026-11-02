import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Info, Plus, X } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { NumericField } from "@/components/ui/NumericField";
import { TextField } from "@/components/ui/TextField";
import { ApiError } from "@/api/client";
import { createFood, getFoodDuplicates, type CreateFoodPayload } from "@/api/foods";
import { useLocale } from "@/i18n";
import { parseDecimalInput, sanitizeDecimalInput } from "@/lib/decimal-input";
import { foodSourceLabel, foodUnitAbbr } from "@/lib/nutrition";
import { createFoodFormSchema, type CreateFoodFormInput, type CreateFoodFormOutput } from "@/lib/schemas/create-food";
import { generateTempId } from "@/lib/temp-id";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import type { Food } from "@/types/food";

type PortionDraft = { tempId: string; label: string; gramsEquivalent: string };
type PortionBasis = "FIXED" | "PORTION";

type CreateFoodFormProps = {
  initialName: string;
  initialBarcode?: string;
  onCreated: (food: Food) => void;
  onCancel: () => void;
};

/**
 * Ported from fitmate-frontend's components/food-diary/create-food-form.tsx.
 * Editing an existing CUSTOM food (the web's `editingFood` prop/pencil icon
 * in the search list) isn't ported — only creation was asked for.
 */
export function CreateFoodForm({ initialName, initialBarcode, onCreated, onCancel }: CreateFoodFormProps) {
  const { t } = useLocale();
  const form = useForm<CreateFoodFormInput, unknown, CreateFoodFormOutput>({
    resolver: zodResolver(createFoodFormSchema(t, !!initialBarcode)),
    defaultValues: {
      name: initialName,
      brand: "",
      baseUnit: "GRAM",
      portionWeight: "100",
      calories: "",
      protein: "",
      carbs: "",
      sugars: "",
      addedSugars: "",
      fat: "",
      saturatedFat: "",
      transFat: "",
      fiber: "",
      sodium: "",
    },
  });

  const [portions, setPortions] = useState<PortionDraft[]>([]);
  const [portionBasis, setPortionBasis] = useState<PortionBasis>("FIXED");
  const [customPortionName, setCustomPortionName] = useState("");

  const mutation = useMutation({
    mutationFn: (data: CreateFoodPayload) => createFood(data),
    onSuccess: onCreated,
  });

  const errors = form.formState.errors;
  const baseUnit = form.watch("baseUnit");
  const unitAbbr = baseUnit === "MILLILITER" ? "mL" : "g";

  const portionWeightValue = form.watch("portionWeight");
  const proteinValue = form.watch("protein");
  const carbsValue = form.watch("carbs");
  const fatValue = form.watch("fat");
  const caloriesValue = form.watch("calories");

  const [duplicateCandidates, setDuplicateCandidates] = useState<Food[] | null>(null);
  const [pendingPayload, setPendingPayload] = useState<CreateFoodPayload | null>(null);
  const [checkingDuplicates, setCheckingDuplicates] = useState(false);

  async function submitPayload(payload: CreateFoodPayload) {
    setCheckingDuplicates(true);
    const candidates = await getFoodDuplicates({
      name: payload.name,
      brand: payload.brand || undefined,
      portionWeight: payload.portionWeight,
      calories: payload.calories,
      protein: payload.protein,
      carbs: payload.carbs,
      fat: payload.fat,
    }).catch(() => []);
    setCheckingDuplicates(false);

    if (candidates.length > 0) {
      setDuplicateCandidates(candidates);
      setPendingPayload(payload);
      return;
    }
    mutation.mutate(payload);
  }

  function dismissDuplicates() {
    setDuplicateCandidates(null);
    setPendingPayload(null);
  }

  const caloriesFromMacros =
    parseDecimalInput(proteinValue || "0") * 4 +
    parseDecimalInput(carbsValue || "0") * 4 +
    parseDecimalInput(fatValue || "0") * 9;
  const caloriesInformed = parseDecimalInput(caloriesValue || "0");
  const showMacroMismatch =
    caloriesInformed > 0 && Math.abs(caloriesFromMacros - caloriesInformed) / caloriesInformed > 0.15;

  function addPortion() {
    setPortions((list) => [...list, { tempId: generateTempId(), label: "", gramsEquivalent: "" }]);
  }

  function updatePortion(tempId: string, patch: Partial<PortionDraft>) {
    setPortions((list) => list.map((item) => (item.tempId === tempId ? { ...item, ...patch } : item)));
  }

  function removePortion(tempId: string) {
    setPortions((list) => list.filter((item) => item.tempId !== tempId));
  }

  const validPortions = portions
    .map((item) => ({ label: item.label.trim(), gramsEquivalent: parseDecimalInput(item.gramsEquivalent) }))
    .filter((item) => item.label.length > 0 && item.gramsEquivalent > 0);
  const hasInvalidPortion = portions.some(
    (item) => item.label.trim().length === 0 || !(parseDecimalInput(item.gramsEquivalent) > 0),
  );
  const customPortionValid =
    portionBasis !== "PORTION" ||
    (customPortionName.trim().length > 0 && parseDecimalInput(portionWeightValue || "0") > 0);

  function onSubmit(data: CreateFoodFormOutput) {
    if (hasInvalidPortion || !customPortionValid) return;
    const allPortions =
      portionBasis === "PORTION" && customPortionName.trim()
        ? [{ label: customPortionName.trim(), gramsEquivalent: data.portionWeight }, ...validPortions]
        : validPortions;
    void submitPayload({
      ...data,
      portions: allPortions.length > 0 ? allPortions : undefined,
      barcode: initialBarcode,
      barcodeType: initialBarcode ? "OTHER" : undefined,
    });
  }

  return (
    <View className="gap-4">
      <AppText variant="bodySm" color="mutedForeground">
        {t("createFood.disclaimer")}
      </AppText>

      {mutation.error && (
        <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
          {mutation.error instanceof ApiError ? mutation.error.message : t("createFood.genericError")}
        </AppText>
      )}

      <Controller
        control={form.control}
        name="name"
        render={({ field, fieldState }) => (
          <TextField
            label={t("createFood.nameLabel")}
            autoFocus
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
          />
        )}
      />

      <Controller
        control={form.control}
        name="brand"
        render={({ field, fieldState }) => (
          <TextField
            label={t("createFood.brandLabel")}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
          />
        )}
      />

      {initialBarcode && (
        <TextField label={t("createFood.barcodeLabel")} value={initialBarcode} editable={false} />
      )}

      <View className="gap-1.5">
        <AppText variant="label" color="mutedForeground">
          {t("createFood.unitLabel")}
        </AppText>
        <Controller
          control={form.control}
          name="baseUnit"
          render={({ field }) => (
            <View className="flex-row gap-2">
              {(["GRAM", "MILLILITER"] as const).map((option) => {
                const active = field.value === option;
                return (
                  <Pressable
                    key={option}
                    onPress={() => field.onChange(option)}
                    className="flex-1 items-center rounded-full py-2"
                    style={{ backgroundColor: active ? colors.foreground : colors.muted }}
                  >
                    <AppText
                      variant="label"
                      style={{
                        fontFamily: fontFamily.bold,
                        color: active ? colors.background : colors.foreground,
                      }}
                    >
                      {t(option === "GRAM" ? "createFood.unitGram" : "createFood.unitMilliliter")}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          )}
        />
      </View>

      <View className="gap-2">
        <AppText variant="label" color="mutedForeground">
          {t("createFood.basisLabel")}
        </AppText>
        <View className="flex-row gap-2">
          {(["FIXED", "PORTION"] as const).map((option) => {
            const active = portionBasis === option;
            return (
              <Pressable
                key={option}
                onPress={() => setPortionBasis(option)}
                className="flex-1 items-center rounded-full py-2"
                style={{ backgroundColor: active ? colors.foreground : colors.muted }}
              >
                <AppText
                  variant="label"
                  style={{
                    fontFamily: fontFamily.bold,
                    color: active ? colors.background : colors.foreground,
                  }}
                >
                  {option === "FIXED"
                    ? t("createFood.basisFixed", { unit: `100${unitAbbr}` })
                    : t("createFood.basisPortion")}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        {portionBasis === "FIXED" ? (
          <NumericField
            control={form.control}
            name="portionWeight"
            label={t("createFood.portionLabel", { unit: unitAbbr })}
          />
        ) : (
          <View className="flex-row gap-2">
            <View className="flex-1">
              <TextField
                label={t("createFood.portionNamePlaceholder")}
                value={customPortionName}
                onChangeText={setCustomPortionName}
              />
            </View>
            <View style={{ width: 96 }}>
              <NumericField control={form.control} name="portionWeight" label={unitAbbr} />
            </View>
          </View>
        )}
        {errors.portionWeight && (
          <AppText variant="caption" color="destructive">
            {errors.portionWeight.message}
          </AppText>
        )}
      </View>

      <NumericField control={form.control} name="calories" label={t("createFood.caloriesLabel")} />
      <NumericField control={form.control} name="carbs" label={t("createFood.carbsLabel")} />

      <View className="gap-3 border-l-2 border-border pl-3">
        <NumericField control={form.control} name="sugars" label={t("createFood.sugarsLabel")} />
        <NumericField control={form.control} name="addedSugars" label={t("createFood.addedSugarsLabel")} />
      </View>

      <NumericField control={form.control} name="protein" label={t("createFood.proteinLabel")} />
      <NumericField control={form.control} name="fat" label={t("createFood.fatLabel")} />

      <View className="gap-3 border-l-2 border-border pl-3">
        <NumericField control={form.control} name="saturatedFat" label={t("createFood.saturatedFatLabel")} />
        <NumericField control={form.control} name="transFat" label={t("createFood.transFatLabel")} />
      </View>

      {showMacroMismatch && (
        <View className="flex-row items-start gap-1.5">
          <Info size={14} color={colors.mutedForeground} style={{ marginTop: 2 }} />
          <AppText variant="caption" color="mutedForeground" className="flex-1">
            {t("createFood.macroMismatch", { calories: String(Math.round(caloriesFromMacros)) })}
          </AppText>
        </View>
      )}

      <NumericField control={form.control} name="fiber" label={t("createFood.fiberLabel")} />
      <NumericField control={form.control} name="sodium" label={t("createFood.sodiumLabel")} />

      <View className="gap-2">
        <AppText variant="label">{t("createFood.namedPortionsTitle")}</AppText>
        <AppText variant="caption" color="mutedForeground">
          {t("createFood.namedPortionsHint", { unit: unitAbbr })}
        </AppText>

        {portions.map((portion) => (
          <View key={portion.tempId} className="flex-row items-center gap-2">
            <View className="flex-1">
              <TextField
                placeholder={t("createFood.portionNamePlaceholder")}
                value={portion.label}
                onChangeText={(text) => updatePortion(portion.tempId, { label: text })}
              />
            </View>
            <View style={{ width: 88 }}>
              <TextField
                keyboardType="decimal-pad"
                placeholder={unitAbbr}
                value={portion.gramsEquivalent}
                onChangeText={(text) => {
                  const next = sanitizeDecimalInput(text);
                  if (next !== null) updatePortion(portion.tempId, { gramsEquivalent: next });
                }}
              />
            </View>
            <Pressable
              accessibilityLabel={t("createFood.removePortionAria")}
              onPress={() => removePortion(portion.tempId)}
              className="shrink-0 p-1"
            >
              <X size={16} color={colors.mutedForeground} />
            </Pressable>
          </View>
        ))}

        <Button
          label={t("createFood.addPortion")}
          variant="secondary"
          size="sm"
          icon={<Plus size={14} color={colors.foreground} />}
          onPress={addPortion}
        />
      </View>

      <View className="flex-row gap-2">
        <Button label={t("createFood.cancel")} variant="secondary" className="flex-1" onPress={onCancel} />
        <Button
          label={
            checkingDuplicates
              ? t("createFood.checkingDuplicates")
              : mutation.isPending
                ? t("createFood.creating")
                : t("createFood.create")
          }
          className="flex-1"
          disabled={mutation.isPending || checkingDuplicates || hasInvalidPortion || !customPortionValid}
          onPress={() => void form.handleSubmit(onSubmit)()}
        />
      </View>

      <BottomSheet open={duplicateCandidates != null} onOpenChange={(open) => !open && dismissDuplicates()}>
        <AppText variant="headingMd">{t("createFood.duplicatesTitle")}</AppText>
        <AppText variant="caption" color="mutedForeground">
          {t("createFood.duplicatesHint")}
        </AppText>
        <View className="gap-1.5">
          {duplicateCandidates?.map((food) => (
            <View key={food.id} className="flex-row items-center justify-between gap-2 rounded-md bg-muted p-2">
              <View className="min-w-0 flex-1">
                <AppText variant="bodySm" numberOfLines={1}>
                  {food.name}
                </AppText>
                <AppText variant="caption" color="mutedForeground">
                  {foodSourceLabel(food, t)} · {Math.round(food.calories)} kcal / {food.portionWeight}
                  {foodUnitAbbr(food.baseUnit)}
                </AppText>
              </View>
              <Button
                label={t("createFood.useThisFood")}
                variant="secondary"
                size="sm"
                onPress={() => {
                  dismissDuplicates();
                  onCreated(food);
                }}
              />
            </View>
          ))}
        </View>
        <Button
          label={t("createFood.createAnywayAction")}
          variant="ghost"
          disabled={mutation.isPending}
          onPress={() => {
            if (pendingPayload) mutation.mutate(pendingPayload);
            dismissDuplicates();
          }}
        />
      </BottomSheet>
    </View>
  );
}
