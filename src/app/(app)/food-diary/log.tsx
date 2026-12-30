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
import { Toast } from "@/components/ui/Toast";
import { BarcodeScanner } from "@/components/food-diary/BarcodeScanner";
import { CreateFoodForm } from "@/components/food-diary/CreateFoodForm";
import {
  CreateRecipeForm,
  newPendingIngredient,
  type PendingIngredient,
} from "@/components/food-diary/CreateRecipeForm";
import { FoodLogPortionSheet } from "@/components/food-diary/FoodLogPortionSheet";
import { IngredientPortionSheet } from "@/components/food-diary/IngredientPortionSheet";
import { ListRowsSkeleton } from "@/components/skeletons/ListRowsSkeleton";
import { useAuth } from "@/auth/AuthContext";
import { deleteFoodLog } from "@/api/foodLogs";
import { getFoodByBarcode, getRecentFoods, searchFoods } from "@/api/foods";
import { getRecipes } from "@/api/recipes";
import {
  invalidateCalorieRedistributionIfYesterday,
  useActiveCalorieRedistribution,
} from "@/hooks/dashboard/useCalorieRedistribution";
import { useTodayFoodLogs } from "@/hooks/dashboard/useTodayFoodLogs";
import { useTodayGoal } from "@/hooks/dashboard/useTodayGoal";
import { useLocale } from "@/i18n";
import { dayRange, parseDateOnly, toDateOnlyString } from "@/lib/date-utils";
import { foodSourceLabel, formatFoodAmount, nutritionFromLog, sumNutrition } from "@/lib/nutrition";
import { adjustMacrosForNewCalorieGoal } from "@/lib/weekly-check-in";
import { useCenterFocusedInput } from "@/hooks/useCenterFocusedInput";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import type { Food } from "@/types/food";
import type { FoodLog } from "@/types/foodLog";

type ActiveTab = "scan" | "add" | "create-food" | "create-recipe";

const HOURS = Array.from({ length: 24 }, (_, i) => i);

export default function FoodLogScreen() {
  const params = useLocalSearchParams<{ day?: string; hour?: string }>();
  const queryClient = useQueryClient();
  const { t } = useLocale();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const day = params.day ? parseDateOnly(params.day) : new Date();
  const [hour, setHour] = useState(params.hour ? Number(params.hour) : 12);
  const [hourSheetOpen, setHourSheetOpen] = useState(false);

  const { from, to } = dayRange(day);
  const dateOnly = toDateOnlyString(day);

  const logsOfDayQuery = useTodayFoodLogs(from, to, true);
  const goalByDateQuery = useTodayGoal(dateOnly, from, to, true);
  const activeRedistributionQuery = useActiveCalorieRedistribution(dateOnly, true);

  const dayTotalsExcluding = sumNutrition((logsOfDayQuery.data ?? []).map(nutritionFromLog));
  const goal = goalByDateQuery.data;
  const activeRedistribution = activeRedistributionQuery.data;
  const calorieGoal =
    (goal?.calorieGoal ?? 0) + (activeRedistribution?.perDayDeltaKcal ?? 0);
  const effectiveGoal = goal
    ? adjustMacrosForNewCalorieGoal(
        {
          calorieGoal: goal.calorieGoal,
          proteinGoal: goal.proteinGoal,
          carbGoal: goal.carbGoal,
          fatGoal: goal.fatGoal,
        },
        calorieGoal,
      )
    : null;
  const macroGoals = {
    protein: effectiveGoal?.proteinGoal ?? 0,
    carbs: effectiveGoal?.carbGoal ?? 0,
    fat: effectiveGoal?.fatGoal ?? 0,
  };

  const [activeTab, setActiveTab] = useState<ActiveTab>("add");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);
  const [editingFood, setEditingFood] = useState<Food | null>(null);
  const [initialBarcode, setInitialBarcode] = useState<string | undefined>();
  const [manualBarcode, setManualBarcode] = useState("");
  const [createFoodPrefillKey, setCreateFoodPrefillKey] = useState(0);
  const [addedCount, setAddedCount] = useState(0);
  const [toast, setToast] = useState<{ message: string; logId: string } | null>(null);
  const [ingredientMode, setIngredientMode] = useState(false);
  const { scrollRef, onLayout: onScrollLayout, onScroll, centerInput } = useCenterFocusedInput();
  const [ingredients, setIngredients] = useState<PendingIngredient[]>([]);
  const [recipesView, setRecipesView] = useState<"list" | "create">("list");

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(search), 200);
    return () => clearTimeout(timeout);
  }, [search]);

  const logsQueryKey = ["food-logs", from, to];

  const recentQuery = useQuery({
    queryKey: ["foods-recent", hour],
    queryFn: () => getRecentFoods(hour),
    enabled: debouncedSearch.length === 0,
  });

  const searchQuery = useQuery({
    queryKey: ["foods-search", debouncedSearch],
    queryFn: () => searchFoods(debouncedSearch),
    enabled: debouncedSearch.length > 0,
  });

  const recipesQuery = useQuery({
    queryKey: ["recipes"],
    queryFn: getRecipes,
  });

  const barcodeMutation = useMutation({
    mutationFn: getFoodByBarcode,
    onSuccess: (food, code) => {
      if (food) {
        setSelectedFood(food);
      } else {
        goToCreateFood("", code);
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
    setEditingFood(null);
    setSearch(name);
    if (barcode) setInitialBarcode(barcode);
    setCreateFoodPrefillKey((key) => key + 1);
    setActiveTab("create-food");
  }

  function goToEditFood(food: Food) {
    setEditingFood(food);
    setActiveTab("create-food");
  }

  function handleCancelCreateFood() {
    setEditingFood(null);
    setActiveTab("add");
  }

  function handleFoodCreated(food: Food) {
    setActiveTab("add");
    setIngredientMode(false);
    setEditingFood(null);
    setSelectedFood(food);
    setSearch("");
    setInitialBarcode(undefined);
    setCreateFoodPrefillKey((key) => key + 1);

    queryClient.setQueriesData<Food[]>({ queryKey: ["foods-search"] }, (current) =>
      current?.map((item) => (item.id === food.id ? food : item)),
    );
    queryClient.setQueriesData<Food[]>({ queryKey: ["foods-recent"] }, (current) =>
      current?.map((item) => (item.id === food.id ? food : item)),
    );
    void queryClient.invalidateQueries({ queryKey: ["foods-search"] });
    void queryClient.invalidateQueries({ queryKey: ["foods-recent"] });
  }

  function handleRecipeCreated(food: Food) {
    setActiveTab("add");
    setIngredients([]);
    setRecipesView("list");
    void queryClient.invalidateQueries({ queryKey: ["recipes"] });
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

      <ScrollView
        ref={scrollRef}
        onLayout={onScrollLayout}
        onScroll={onScroll}
        scrollEventThrottle={16}
        className="flex-1"
        contentContainerClassName="gap-4 px-4 pb-6"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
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
        </View>

        <View style={{ display: activeTab === "add" ? "flex" : "none" }} className="gap-1">
          <AppText variant="caption" color="mutedForeground" style={{ fontFamily: fontFamily.bold }}>
            {debouncedSearch.length > 0 ? t("foodLog.results") : t("foodLog.recent")}
          </AppText>

          {isLoading && <ListRowsSkeleton count={5} showTag />}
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
          {items?.filter((food) => !ingredientMode || food.baseUnit !== "SERVING").map((food) => {
            const sourceLabel = foodSourceLabel(food, user?.id, t);
            return (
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
                    {sourceLabel && (
                      <View className="shrink-0 rounded-full bg-muted px-2 py-0.5">
                        <AppText variant="caption" color="mutedForeground" style={{ fontFamily: fontFamily.bold }}>
                          {sourceLabel}
                        </AppText>
                      </View>
                    )}
                  </View>
                  <AppText variant="caption" color="mutedForeground">
                    {formatFoodAmount(food.portionWeight, food.baseUnit, t)} · {Math.round(food.calories)} kcal
                  </AppText>
                </View>
                <ChevronRight size={16} color={colors.mutedForeground} />
              </Pressable>
            );
          })}
        </View>

        <View style={{ display: activeTab === "create-food" ? "flex" : "none" }}>
          <CreateFoodForm
            key={editingFood?.id ?? `new-${createFoodPrefillKey}`}
            initialName={search}
            initialBarcode={initialBarcode}
            editingFood={editingFood ?? undefined}
            onCreated={handleFoodCreated}
            onCancel={handleCancelCreateFood}
            onFocusInput={centerInput}
          />
        </View>

        <View style={{ display: activeTab === "create-recipe" ? "flex" : "none" }}>
          {recipesView === "create" ? (
            <CreateRecipeForm
              initialName=""
              ingredients={ingredients}
              onAddIngredientClick={handleAddIngredientClick}
              onRemoveIngredient={(tempId) =>
                setIngredients((list) => list.filter((item) => item.tempId !== tempId))
              }
              onCreated={handleRecipeCreated}
              onCancel={() => setRecipesView("list")}
            />
          ) : (
            <View className="gap-4">
              <View className="gap-1">
                {recipesQuery.isLoading && <ListRowsSkeleton count={3} />}
                {!recipesQuery.isLoading && (recipesQuery.data?.length ?? 0) === 0 && (
                  <AppText variant="bodySm" color="mutedForeground" className="py-3">
                    {t("createRecipe.listEmpty")}
                  </AppText>
                )}
                {recipesQuery.data?.map((recipe) => (
                  <View key={recipe.id} className="gap-0.5 border-b border-border py-3">
                    <AppText variant="bodyMd">{recipe.name}</AppText>
                    <AppText variant="caption" color="mutedForeground">
                      {t("createRecipe.listItemSubtitle", {
                        servings: String(recipe.servings),
                        calories: String(Math.round(recipe.food.calories / recipe.servings)),
                      })}
                    </AppText>
                  </View>
                ))}
              </View>
              <Button label={t("createRecipe.createButton")} onPress={() => setRecipesView("create")} />
            </View>
          )}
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
            <FoodLogPortionSheet
              mode="add"
              food={selectedFood}
              day={day}
              hour={hour}
              calorieGoal={calorieGoal}
              macroGoals={macroGoals}
              dayTotalsExcluding={dayTotalsExcluding}
              onEditFood={(food) => {
                setSelectedFood(null);
                goToEditFood(food);
              }}
              onAdded={(log: FoodLog) => {
                setSelectedFood(null);
                setAddedCount((count) => count + 1);
                setSearch("");
                setDebouncedSearch("");
                setToast({ message: t("foodLog.addedToast", { name: log.food.name }), logId: log.id });
                void queryClient.invalidateQueries({ queryKey: logsQueryKey });
                invalidateCalorieRedistributionIfYesterday(queryClient, day);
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
        <Toast
          message={toast.message}
          actionLabel={t("foodLog.undo")}
          onAction={() => {
            void deleteFoodLog(toast.logId).then(() => {
              void queryClient.invalidateQueries({ queryKey: logsQueryKey });
              invalidateCalorieRedistributionIfYesterday(queryClient, day);
            });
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
