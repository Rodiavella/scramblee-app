import { useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Info, Plus, X } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { MacroDot } from "@/components/ui/MacroDot";
import { NumericField } from "@/components/ui/NumericField";
import { TextField } from "@/components/ui/TextField";
import { useAuth } from "@/auth/AuthContext";
import { ApiError } from "@/api/client";
import { createFood, getFoodDuplicates, updateFood, type CreateFoodPayload } from "@/api/foods";
import { useLocale } from "@/i18n";
import { DECIMAL_SEPARATOR, parseDecimalInput, sanitizeDecimalInput } from "@/lib/decimal-input";
import { foodSourceLabel, formatFoodAmount } from "@/lib/nutrition";
import { createFoodFormSchema, type CreateFoodFormInput, type CreateFoodFormOutput } from "@/lib/schemas/create-food";
import { generateTempId } from "@/lib/temp-id";
import type { FocusableInput } from "@/hooks/useCenterFocusedInput";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import type { Food } from "@/types/food";

type PortionDraft = { tempId: string; label: string; gramsEquivalent: string };

type CreateFoodFormProps = {
  initialName: string;
  initialBarcode?: string;
  editingFood?: Food;
  onCreated: (food: Food) => void;
  onCancel: () => void;
  onFocusInput?: (input: FocusableInput | null) => void;
};

function toInputValue(value: number): string {
  return String(Math.round(value * 100) / 100).replace(".", DECIMAL_SEPARATOR);
}

function toOptionalInputValue(value: number | null | undefined): string {
  return value == null ? "" : toInputValue(value);
}

export function CreateFoodForm({
  initialName,
  initialBarcode,
  editingFood,
  onCreated,
  onCancel,
  onFocusInput,
}: CreateFoodFormProps) {
  const { t } = useLocale();
  const { user } = useAuth();
  const brandInputRef = useRef<FocusableInput>(null);
  const caloriesInputRef = useRef<FocusableInput>(null);
  const canEditInPlace = editingFood != null && editingFood.createdByUserId === user?.id;
  const form = useForm<CreateFoodFormInput, unknown, CreateFoodFormOutput>({
    resolver: zodResolver(createFoodFormSchema(t, !!initialBarcode)),
    defaultValues: {
      name: editingFood?.name ?? initialName,
      brand: editingFood?.brand ?? "",
      baseUnit: editingFood?.baseUnit ?? "GRAM",
      portionWeight: editingFood ? toInputValue(editingFood.portionWeight) : "100",
      calories: editingFood ? toInputValue(editingFood.calories) : "",
      protein: editingFood ? toInputValue(editingFood.protein) : "",
      carbs: editingFood ? toInputValue(editingFood.carbs) : "",
      sugars: toOptionalInputValue(editingFood?.sugars),
      addedSugars: toOptionalInputValue(editingFood?.addedSugars),
      fat: editingFood ? toInputValue(editingFood.fat) : "",
      saturatedFat: toOptionalInputValue(editingFood?.saturatedFat),
      transFat: toOptionalInputValue(editingFood?.transFat),
      fiber: toOptionalInputValue(editingFood?.fiber),
      sodium: toOptionalInputValue(editingFood?.sodium),
    },
  });

  const [portions, setPortions] = useState<PortionDraft[]>(
    editingFood?.portions.map((portion) => ({
      tempId: portion.id,
      label: portion.label,
      gramsEquivalent: toInputValue(portion.gramsEquivalent),
    })) ?? [],
  );

  const mutation = useMutation({
    mutationFn: (data: CreateFoodPayload) =>
      editingFood && editingFood.createdByUserId === user?.id
        ? updateFood(editingFood.id, data)
        : createFood(data),
    onSuccess: onCreated,
  });

  const errors = form.formState.errors;
  const baseUnit = form.watch("baseUnit");
  const isServing = baseUnit === "SERVING";
  const unitAbbr = baseUnit === "MILLILITER" ? "mL" : "g";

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
    }).then(
      (result) => result.filter((food) => !(canEditInPlace && food.id === editingFood?.id)),
      () => [],
    );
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

  function onSubmit(data: CreateFoodFormOutput) {
    if (!isServing && hasInvalidPortion) return;
    void submitPayload({
      ...data,
      portionWeight: isServing ? 1 : data.portionWeight,
      portions: !isServing && validPortions.length > 0 ? validPortions : undefined,
      barcode: initialBarcode,
      barcodeType: initialBarcode ? "OTHER" : undefined,
    });
  }

  return (
    <View className="gap-4">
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
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => brandInputRef.current?.focus()}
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
            ref={brandInputRef}
            label={t("createFood.brandLabel")}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => caloriesInputRef.current?.focus()}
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
              {(["GRAM", "MILLILITER", "SERVING"] as const).map((option) => {
                const active = field.value === option;
                return (
                  <Pressable
                    key={option}
                    onPress={() => {
                      if (option === field.value) return;
                      if (option === "SERVING") {
                        form.setValue("portionWeight", "1");
                      } else if (field.value === "SERVING") {
                        form.setValue("portionWeight", "100");
                      }
                      field.onChange(option);
                    }}
                    className="flex-1 items-center justify-center rounded-full px-2 py-2"
                    style={{ backgroundColor: active ? colors.foreground : colors.muted }}
                  >
                    <AppText
                      variant="label"
                      style={{
                        fontFamily: fontFamily.bold,
                        color: active ? colors.background : colors.foreground,
                      }}
                    >
                      {t(
                        option === "GRAM"
                          ? "createFood.unitGram"
                          : option === "MILLILITER"
                            ? "createFood.unitMilliliter"
                            : "createFood.unitServing",
                      )}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          )}
        />
      </View>

      {isServing ? (
        <AppText variant="caption" color="mutedForeground">
          {t("createFood.servingHint")}
        </AppText>
      ) : (
        <View className="gap-1.5">
          <NumericField
            control={form.control}
            name="portionWeight"
            label={t("createFood.portionLabel", { unit: unitAbbr })}
          />
          {errors.portionWeight && (
            <AppText variant="caption" color="destructive">
              {errors.portionWeight.message}
            </AppText>
          )}
        </View>
      )}

      <NumericField control={form.control} name="calories" onFocusInput={onFocusInput} inputRef={caloriesInputRef} label={t("createFood.caloriesLabel")} />

      <View className="gap-1.5">
        <View className="flex-row items-center gap-1.5">
          <MacroDot macro="carbs" />
          <AppText variant="label" color="mutedForeground">
            {t("createFood.carbsLabel")}
          </AppText>
        </View>
        <NumericField control={form.control} name="carbs" onFocusInput={onFocusInput} />
      </View>

      <View className="gap-3 border-l-2 border-border pl-3">
        <NumericField control={form.control} name="sugars" onFocusInput={onFocusInput} label={t("createFood.sugarsLabel")} />
        <NumericField control={form.control} name="addedSugars" onFocusInput={onFocusInput} label={t("createFood.addedSugarsLabel")} />
      </View>

      <View className="gap-1.5">
        <View className="flex-row items-center gap-1.5">
          <MacroDot macro="protein" />
          <AppText variant="label" color="mutedForeground">
            {t("createFood.proteinLabel")}
          </AppText>
        </View>
        <NumericField control={form.control} name="protein" onFocusInput={onFocusInput} />
      </View>

      <View className="gap-1.5">
        <View className="flex-row items-center gap-1.5">
          <MacroDot macro="fat" />
          <AppText variant="label" color="mutedForeground">
            {t("createFood.fatLabel")}
          </AppText>
        </View>
        <NumericField control={form.control} name="fat" onFocusInput={onFocusInput} />
      </View>

      <View className="gap-3 border-l-2 border-border pl-3">
        <NumericField control={form.control} name="saturatedFat" onFocusInput={onFocusInput} label={t("createFood.saturatedFatLabel")} />
        <NumericField control={form.control} name="transFat" onFocusInput={onFocusInput} label={t("createFood.transFatLabel")} />
      </View>

      {showMacroMismatch && (
        <View className="flex-row items-start gap-1.5">
          <Info size={14} color={colors.mutedForeground} style={{ marginTop: 2 }} />
          <AppText variant="caption" color="mutedForeground" className="flex-1">
            {t("createFood.macroMismatch", { calories: String(Math.round(caloriesFromMacros)) })}
          </AppText>
        </View>
      )}

      <NumericField control={form.control} name="fiber" onFocusInput={onFocusInput} label={t("createFood.fiberLabel")} />
      <NumericField control={form.control} name="sodium" onFocusInput={onFocusInput} label={t("createFood.sodiumLabel")} />

      {!isServing && (
        <View className="mt-4 gap-2">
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
      )}

      <View className="mt-4 flex-row gap-2">
        <Button label={t("createFood.cancel")} variant="secondary" className="flex-1" onPress={onCancel} />
        <Button
          label={
            checkingDuplicates || mutation.isPending
              ? t("createFood.saving")
              : editingFood
                ? t("createFood.save")
                : t("createFood.create")
          }
          className="flex-1"
          disabled={mutation.isPending || checkingDuplicates || hasInvalidPortion}
          onPress={() => void form.handleSubmit(onSubmit)()}
        />
      </View>

      <BottomSheet open={duplicateCandidates != null} onOpenChange={(open) => !open && dismissDuplicates()}>
        <AppText variant="headingMd">{t("createFood.duplicatesTitle")}</AppText>
        <AppText variant="caption" color="mutedForeground">
          {t("createFood.duplicatesHint")}
        </AppText>
        <View className="gap-1.5">
          {duplicateCandidates?.map((food) => {
            const sourceLabel = foodSourceLabel(food, user?.id, t);
            return (
              <View key={food.id} className="flex-row items-center justify-between gap-2 rounded-md bg-muted p-2">
                <View className="min-w-0 flex-1">
                  <AppText variant="bodySm" numberOfLines={1}>
                    {food.name}
                  </AppText>
                  <AppText variant="caption" color="mutedForeground">
                    {sourceLabel ? `${sourceLabel} · ` : ""}
                    {Math.round(food.calories)} kcal / {formatFoodAmount(food.portionWeight, food.baseUnit, t)}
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
            );
          })}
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
