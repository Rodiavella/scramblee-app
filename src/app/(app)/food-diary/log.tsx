import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChefHat, ChevronRight, Plus, ScanBarcode, Search, X } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { BarcodeScanner } from "@/components/food-diary/BarcodeScanner";
import { CreateFoodForm } from "@/components/food-diary/CreateFoodForm";
import {
  CreateRecipeForm,
  newPendingIngredient,
  type PendingIngredient,
} from "@/components/food-diary/CreateRecipeForm";
import { IngredientPortionSheet } from "@/components/food-diary/IngredientPortionSheet";
import { LogPortionSheet } from "@/components/food-diary/LogPortionSheet";
import { deleteFoodLog } from "@/api/foodLogs";
import { getFoodByBarcode, getRecentFoods, searchFoods } from "@/api/foods";
import { useTodayFoodLogs } from "@/hooks/dashboard/useTodayFoodLogs";
import { useTodayGoal } from "@/hooks/dashboard/useTodayGoal";
import { useLocale } from "@/i18n";
import { dayRange, parseDateOnly, toDateOnlyString } from "@/lib/date-utils";
import { foodUnitAbbr, nutritionFromLog, sumNutrition } from "@/lib/nutrition";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import type { Food } from "@/types/food";
import type { FoodLog } from "@/types/foodLog";

type ActiveTab = "scan" | "add" | "create-food" | "create-recipe";

const HOURS = Array.from({ length: 24 }, (_, i) => i);

/**
 * Ported from fitmate-frontend's (protected)/food-diary/log/page.tsx —
 * same 4 tabs, same state machine. All 4 tab bodies stay mounted (RN's
 * `display: 'none'` is the equivalent of the web's `hidden` className),
 * so typed state survives switching tabs; the camera inside the "scan"
 * tab is still the one deliberate exception, mounted only while that tab
 * is active (battery/privacy — same call the web makes).
 *
 * Not ported: editing an existing CUSTOM food (the web's pencil icon in
 * the search list) and the manual close ("X") button on the hour picker
 * use a BottomSheet list instead of a native <select>.
 */
export default function FoodLogScreen() {
  const params = useLocalSearchParams<{ day?: string; hour?: string }>();
  const queryClient = useQueryClient();
  const { t } = useLocale();
  const insets = useSafeAreaInsets();

  const day = params.day ? parseDateOnly(params.day) : new Date();
  const [hour, setHour] = useState(params.hour ? Number(params.hour) : 12);
  const [hourSheetOpen, setHourSheetOpen] = useState(false);

  const { from, to } = dayRange(day);
  const dateOnly = toDateOnlyString(day);

  const logsOfDayQuery = useTodayFoodLogs(from, to, true);
  const goalByDateQuery = useTodayGoal(dateOnly, true);

  const dayTotalsExcluding = sumNutrition((logsOfDayQuery.data ?? []).map(nutritionFromLog));
  const goal = goalByDateQuery.data;
  const calorieGoal = goal?.calorieGoal ?? 0;
  const macroGoals = {
    protein: goal?.proteinGoal ?? 0,
    carbs: goal?.carbGoal ?? 0,
    fat: goal?.fatGoal ?? 0,
  };

  const [activeTab, setActiveTab] = useState<ActiveTab>("add");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);
  const [initialBarcode, setInitialBarcode] = useState<string | undefined>();
  const [manualBarcode, setManualBarcode] = useState("");
  const [createFoodPrefillKey, setCreateFoodPrefillKey] = useState(0);
  const [addedCount, setAddedCount] = useState(0);
  const [toast, setToast] = useState<{ message: string; logId: string } | null>(null);
  const [notFoundBarcode, setNotFoundBarcode] = useState(false);
  const [ingredientMode, setIngredientMode] = useState(false);
  const [ingredients, setIngredients] = useState<PendingIngredient[]>([]);

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(search), 200);
    return () => clearTimeout(timeout);
  }, [search]);

  const logsQueryKey = ["food-logs", from, to];

  const recentQuery = useQuery({
    queryKey: ["foods-recent"],
    queryFn: getRecentFoods,
    enabled: debouncedSearch.length === 0,
  });

  const searchQuery = useQuery({
    queryKey: ["foods-search", debouncedSearch],
    queryFn: () => searchFoods(debouncedSearch),
    enabled: debouncedSearch.length > 0,
  });

  const barcodeMutation = useMutation({
    mutationFn: getFoodByBarcode,
    onSuccess: (food) => {
      if (food) {
        setNotFoundBarcode(false);
        setSelectedFood(food);
      } else {
        setNotFoundBarcode(true);
      }
    },
  });

  function handleDetected(code: string) {
    setInitialBarcode(code);
    barcodeMutation.mutate(code);
  }

  function handleManualBarcodeSubmit() {
    if (!manualBarcode.trim()) return;
    handleDetected(manualBarcode.trim());
  }

  function handleClose() {
    if (router.canGoBack()) router.back();
    else router.replace("/diario");
  }

  function goToCreateFood(name: string, barcode?: string) {
    setSearch(name);
    if (barcode) setInitialBarcode(barcode);
    setNotFoundBarcode(false);
    setCreateFoodPrefillKey((key) => key + 1);
    setActiveTab("create-food");
  }

  function handleFoodCreated(food: Food) {
    setActiveTab("add");
    setIngredientMode(false);
    setNotFoundBarcode(false);
    setSelectedFood(food);
  }

  function handleRecipeCreated(food: Food) {
    setActiveTab("add");
    setIngredients([]);
    setSelectedFood(food);
  }

  function handleAddIngredientClick() {
    setIngredientMode(true);
    setSearch("");
    setDebouncedSearch("");
    setActiveTab("add");
  }

  const items = debouncedSearch.length > 0 ? searchQuery.data : recentQuery.data;
  const isLoading = debouncedSearch.length > 0 ? searchQuery.isLoading : recentQuery.isLoading;

  const TABS: { value: ActiveTab; label: string; icon: typeof ScanBarcode }[] = [
    { value: "scan", label: t("foodLog.tabScan"), icon: ScanBarcode },
    { value: "add", label: t("foodLog.tabAdd"), icon: Search },
    { value: "create-food", label: t("foodLog.tabCreateFood"), icon: Plus },
    { value: "create-recipe", label: t("foodLog.tabCreateRecipe"), icon: ChefHat },
  ];

  return (
    <View className="flex-1 bg-background">
      <View style={{ paddingTop: insets.top + 12 }} className="gap-3 px-4 pb-3">
        <View className="flex-row items-center justify-between gap-3">
          <Pressable
            accessibilityLabel={t("common.close")}
            onPress={handleClose}
            className="size-9 items-center justify-center"
          >
            <X size={20} color={colors.foreground} />
          </Pressable>

          <Pressable onPress={() => setHourSheetOpen(true)}>
            <AppText variant="headingMd">{String(hour).padStart(2, "0")}:00</AppText>
          </Pressable>

          {addedCount > 0 ? (
            <Pressable onPress={handleClose}>
              <AppText variant="label" color="primary" style={{ fontFamily: fontFamily.bold }}>
                {t("foodLog.done", { count: String(addedCount) })}
              </AppText>
            </Pressable>
          ) : (
            <View className="size-9" />
          )}
        </View>

        <View className="flex-row justify-around border-b border-border">
          {TABS.map(({ value, label, icon: Icon }) => {
            const active = activeTab === value;
            return (
              <Pressable
                key={value}
                onPress={() => setActiveTab(value)}
                className="flex-1 items-center gap-1 border-b-2 py-2"
                style={{ borderColor: active ? colors.primary : "transparent" }}
              >
                <Icon size={18} color={active ? colors.primary : colors.mutedForeground} />
                <AppText
                  variant="caption"
                  style={{
                    color: active ? colors.primary : colors.mutedForeground,
                    fontFamily: active ? fontFamily.bold : fontFamily.regular,
                    textAlign: "center",
                  }}
                >
                  {label}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        {activeTab === "add" && (
          <TextField
            placeholder={t("foodLog.searchPlaceholder")}
            autoFocus
            value={search}
            onChangeText={setSearch}
          />
        )}
      </View>

      <ScrollView className="flex-1" contentContainerClassName="gap-4 px-4 pb-6">
        <View style={{ display: activeTab === "scan" ? "flex" : "none" }} className="gap-3">
          {activeTab === "scan" && <BarcodeScanner onDetected={handleDetected} />}
          <AppText variant="caption" color="mutedForeground" style={{ fontFamily: fontFamily.bold }}>
            {t("foodLog.orTypeCode")}
          </AppText>
          <View className="flex-row items-center gap-2">
            <View className="flex-1">
              <TextField
                keyboardType="numeric"
                value={manualBarcode}
                onChangeText={setManualBarcode}
                onSubmitEditing={handleManualBarcodeSubmit}
              />
            </View>
            <Button label={t("common.search")} variant="secondary" onPress={handleManualBarcodeSubmit} />
          </View>
          {notFoundBarcode && (
            <View className="gap-2 rounded-md bg-card p-3">
              <AppText variant="bodySm">{t("foodLog.barcodeNotFoundTitle")}</AppText>
              <Button
                label={t("foodLog.registerWithCode")}
                variant="ghost"
                className="self-start"
                onPress={() => goToCreateFood("", initialBarcode)}
              />
            </View>
          )}
        </View>

        <View style={{ display: activeTab === "add" ? "flex" : "none" }} className="gap-1">
          <AppText variant="caption" color="mutedForeground" style={{ fontFamily: fontFamily.bold }}>
            {debouncedSearch.length > 0 ? t("foodLog.results") : t("foodLog.recent")}
          </AppText>

          {isLoading && (
            <AppText variant="bodySm" color="mutedForeground" className="py-3">
              {t("common.loading")}
            </AppText>
          )}
          {!isLoading && debouncedSearch.length > 0 && items?.length === 0 && (
            <View className="gap-2 py-3">
              <AppText variant="bodySm" color="mutedForeground">
                {t("foodLog.empty")}
              </AppText>
              {!ingredientMode && (
                <Button
                  label={t("foodLog.createWithName", { name: debouncedSearch })}
                  variant="ghost"
                  className="self-start"
                  onPress={() => goToCreateFood(debouncedSearch)}
                />
              )}
            </View>
          )}
          {items?.map((food) => (
            <Pressable
              key={food.id}
              onPress={() => setSelectedFood(food)}
              className="flex-row items-center justify-between gap-3 border-b border-border py-3"
            >
              <View className="min-w-0 flex-1 gap-0.5">
                <View className="flex-row items-center gap-2">
                  <AppText variant="bodyMd" numberOfLines={1} className="flex-1">
                    {food.brand ? `${food.name} - ${food.brand}` : food.name}
                  </AppText>
                  <View className="shrink-0 rounded-full bg-muted px-2 py-0.5">
                    <AppText variant="caption" color="mutedForeground" style={{ fontFamily: fontFamily.bold }}>
                      {food.source === "TACO"
                        ? t("foodSource.taco")
                        : food.source === "RECIPE"
                          ? t("foodSource.recipe")
                          : t("foodSource.mine")}
                    </AppText>
                  </View>
                </View>
                <AppText variant="caption" color="mutedForeground">
                  {food.portionWeight}
                  {foodUnitAbbr(food.baseUnit)} · {Math.round(food.calories)} kcal
                </AppText>
              </View>
              <ChevronRight size={16} color={colors.mutedForeground} />
            </Pressable>
          ))}
        </View>

        <View style={{ display: activeTab === "create-food" ? "flex" : "none" }}>
          <CreateFoodForm
            key={`new-${createFoodPrefillKey}`}
            initialName={search}
            initialBarcode={initialBarcode}
            onCreated={handleFoodCreated}
            onCancel={() => setActiveTab("add")}
          />
        </View>

        <View style={{ display: activeTab === "create-recipe" ? "flex" : "none" }}>
          <CreateRecipeForm
            initialName=""
            ingredients={ingredients}
            onAddIngredientClick={handleAddIngredientClick}
            onRemoveIngredient={(tempId) =>
              setIngredients((list) => list.filter((item) => item.tempId !== tempId))
            }
            onCreated={handleRecipeCreated}
            onCancel={() => setActiveTab("add")}
          />
        </View>
      </ScrollView>

      <BottomSheet open={selectedFood != null} onOpenChange={(open) => !open && setSelectedFood(null)}>
        {selectedFood &&
          (ingredientMode ? (
            <IngredientPortionSheet
              food={selectedFood}
              ctaLabel={t("createRecipe.addIngredientButton")}
              onConfirm={(quantityGrams) => {
                setIngredients((list) => [...list, newPendingIngredient(selectedFood, quantityGrams)]);
                setSelectedFood(null);
                setIngredientMode(false);
                setActiveTab("create-recipe");
              }}
            />
          ) : (
            <LogPortionSheet
              food={selectedFood}
              day={day}
              hour={hour}
              calorieGoal={calorieGoal}
              macroGoals={macroGoals}
              dayTotalsExcluding={dayTotalsExcluding}
              onAdded={(log: FoodLog) => {
                setSelectedFood(null);
                setAddedCount((count) => count + 1);
                setSearch("");
                setDebouncedSearch("");
                setToast({ message: t("foodLog.addedToast", { name: log.food.name }), logId: log.id });
                void queryClient.invalidateQueries({ queryKey: logsQueryKey });
              }}
            />
          ))}
      </BottomSheet>

      <BottomSheet open={hourSheetOpen} onOpenChange={setHourSheetOpen}>
        {HOURS.map((h) => (
          <Pressable
            key={h}
            onPress={() => {
              setHour(h);
              setHourSheetOpen(false);
            }}
            className="py-2.5"
          >
            <AppText
              variant="bodyMd"
              style={{ textAlign: "center", color: h === hour ? colors.primary : colors.foreground }}
            >
              {String(h).padStart(2, "0")}:00
            </AppText>
          </Pressable>
        ))}
      </BottomSheet>

      {toast && (
        <FoodLogToast
          message={toast.message}
          onUndo={() => {
            void deleteFoodLog(toast.logId).then(() =>
              queryClient.invalidateQueries({ queryKey: logsQueryKey }),
            );
            setAddedCount((count) => Math.max(0, count - 1));
            setToast(null);
          }}
          onDismiss={() => setToast(null)}
          bottomInset={insets.bottom}
        />
      )}
    </View>
  );
}

/** Ported from fitmate-frontend's components/ui/toast.tsx — same 4s auto-dismiss. */
function FoodLogToast({
  message,
  onUndo,
  onDismiss,
  bottomInset,
}: {
  message: string;
  onUndo: () => void;
  onDismiss: () => void;
  bottomInset: number;
}) {
  const { t } = useLocale();

  useEffect(() => {
    const timeout = setTimeout(onDismiss, 4000);
    return () => clearTimeout(timeout);
  }, [onDismiss]);

  return (
    <View
      className="absolute inset-x-4 flex-row items-center justify-between gap-3 rounded-md bg-foreground px-3 py-2.5"
      style={{ bottom: bottomInset + 80 }}
    >
      <AppText variant="bodySm" color="background" numberOfLines={1} className="min-w-0 flex-1">
        {message}
      </AppText>
      <Pressable onPress={onUndo}>
        <AppText variant="bodySm" color="background" style={{ fontFamily: fontFamily.bold }}>
          {t("foodLog.undo")}
        </AppText>
      </Pressable>
    </View>
  );
}
