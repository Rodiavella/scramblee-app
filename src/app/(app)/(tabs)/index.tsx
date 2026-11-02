import { LogOut } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/auth/AuthContext";
import { AppText } from "@/components/ui/AppText";
import { RemainingCaloriesCard } from "@/components/dashboard/RemainingCaloriesCard";
import { MacrosRingCard } from "@/components/dashboard/MacrosRingCard";
import { useTodayFoodLogs } from "@/hooks/dashboard/useTodayFoodLogs";
import { useTodayGoal } from "@/hooks/dashboard/useTodayGoal";
import { useLocale } from "@/i18n";
import { dayRange, toDateOnlyString } from "@/lib/date-utils";
import { colors } from "@/theme/colors";
import { nutritionFromLog, sumNutrition } from "@/lib/nutrition";

export default function TodayScreen() {
  const { user, logout } = useAuth();
  const { t } = useLocale();
  const insets = useSafeAreaInsets();

  const today = new Date();
  const dateOnly = toDateOnlyString(today);
  const { from, to } = dayRange(today);
  const enabled = !!user;

  const foodLogsQuery = useTodayFoodLogs(from, to, enabled);
  const goalByDateQuery = useTodayGoal(dateOnly, enabled);

  const dayGoal = goalByDateQuery.data;
  const dayTotals = sumNutrition((foodLogsQuery.data ?? []).map(nutritionFromLog));
  const nutritionLoading = foodLogsQuery.isLoading || goalByDateQuery.isLoading;

  return (
    <View className="flex-1 bg-background">
      <View
        className="flex-row items-start justify-between px-4 pb-2"
        style={{ paddingTop: insets.top + 12 }}
      >
        <View className="gap-1">
          <AppText variant="headingLg">
            {t("dashboard.greeting", { name: user?.firstName ?? "" })}
          </AppText>
          <AppText variant="bodySm" color="mutedForeground">
            {t("dashboard.subtitle")}
          </AppText>
        </View>
        {/* Placeholder for the avatar/settings entry point from
            telas-principais-spec.md §1 — there's no Settings screen yet,
            so this is a stand-in that at least lets the account log out. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("common.logout")}
          onPress={() => void logout()}
          className="rounded-full p-2 active:bg-accent"
        >
          <LogOut size={20} color={colors.mutedForeground} />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-4 px-4 pb-6"
      >
        {nutritionLoading ? (
          <AppText
            variant="bodySm"
            color="mutedForeground"
            style={{ textAlign: "center" }}
          >
            {t("common.loading")}
          </AppText>
        ) : (
          <>
            <RemainingCaloriesCard
              consumed={dayTotals.calories}
              goal={dayGoal?.calorieGoal}
            />
            <MacrosRingCard
              totals={{
                protein: dayTotals.protein,
                carbs: dayTotals.carbs,
                fat: dayTotals.fat,
              }}
              goals={
                dayGoal
                  ? {
                      protein: dayGoal.proteinGoal,
                      carbs: dayGoal.carbGoal,
                      fat: dayGoal.fatGoal,
                    }
                  : null
              }
            />
            {!dayGoal && (
              <AppText
                variant="bodySm"
                color="mutedForeground"
                style={{ textAlign: "center" }}
              >
                {t("dashboard.nutrition.noGoal")}
              </AppText>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}
