import { router } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { getWorkoutVolumeReport } from "@/api/workouts";
import { useLocale } from "@/i18n";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";

/** Ported from fitmate-frontend's (protected)/activities/report/page.tsx. */
export default function WorkoutReportScreen() {
  const { t } = useLocale();
  const insets = useSafeAreaInsets();
  const reportQuery = useQuery({ queryKey: ["workout-volume-report"], queryFn: getWorkoutVolumeReport });

  const groups = reportQuery.data?.byMuscleGroup ?? [];
  const maxWeeklySets = Math.max(1, ...groups.flatMap((group) => [group.plannedWeeklySets, group.executedWeeklySets]));
  const hasAnyVolume = groups.some((group) => group.plannedWeeklySets > 0 || group.executedWeeklySets > 0);

  return (
    <View className="flex-1 bg-background">
      <ScrollView className="flex-1" contentContainerClassName="gap-4 px-4 pb-6">
        <View style={{ height: insets.top + 8 }} />
        <Pressable onPress={() => router.back()} className="flex-row items-center gap-1 self-start">
          <ArrowLeft size={16} color={colors.mutedForeground} />
          <AppText variant="bodySm" color="mutedForeground">
            {t("activities.report.backLink")}
          </AppText>
        </Pressable>

        <View className="gap-2">
          <AppText variant="headingXl">{t("activities.report.title")}</AppText>
          <AppText variant="bodySm" color="mutedForeground">
            {t("activities.report.description")}
          </AppText>
          <View className="flex-row items-center gap-4">
            <View className="flex-row items-center gap-1.5">
              <View className="size-2.5 rounded-full bg-primary" />
              <AppText variant="caption" color="mutedForeground">
                {t("activities.report.plannedLegend")}
              </AppText>
            </View>
            <View className="flex-row items-center gap-1.5">
              <View className="size-2.5 rounded-full" style={{ backgroundColor: colors.mutedForeground, opacity: 0.6 }} />
              <AppText variant="caption" color="mutedForeground">
                {t("activities.report.executedLegend")}
              </AppText>
            </View>
          </View>
        </View>

        {reportQuery.isLoading && (
          <AppText variant="bodySm" color="mutedForeground">
            {t("activities.report.loading")}
          </AppText>
        )}
        {!reportQuery.isLoading && !hasAnyVolume && (
          <AppText variant="bodySm" color="mutedForeground">
            {t("activities.report.empty")}
          </AppText>
        )}

        {groups.map((group) => (
          <Card key={group.muscleGroup} className="gap-2">
            <AppText variant="bodyMd" style={{ fontFamily: fontFamily.semibold }}>
              {t(`muscleGroup.${group.muscleGroup}`)}
            </AppText>

            <View className="gap-1">
              <View className="flex-row items-center justify-between">
                <AppText variant="caption" color="mutedForeground">
                  {t("activities.report.plannedLabel")}
                </AppText>
                <AppText variant="caption" color="mutedForeground">
                  {group.plannedWeeklySets}
                </AppText>
              </View>
              <View className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <View
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${(group.plannedWeeklySets / maxWeeklySets) * 100}%` }}
                />
              </View>
            </View>

            <View className="gap-1">
              <View className="flex-row items-center justify-between">
                <AppText variant="caption" color="mutedForeground">
                  {t("activities.report.executedLabel")}
                </AppText>
                <AppText variant="caption" color="mutedForeground">
                  {group.executedWeeklySets}
                </AppText>
              </View>
              <View className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <View
                  className="h-full rounded-full"
                  style={{ width: `${(group.executedWeeklySets / maxWeeklySets) * 100}%`, backgroundColor: colors.mutedForeground, opacity: 0.6 }}
                />
              </View>
            </View>

            {(group.plannedWeeklySets > 0 || group.executedWeeklySets > 0) && group.subRegions.length > 0 && (
              <View className="gap-1.5 border-t border-border pt-2">
                {group.subRegions.map((sub) => (
                  <View key={sub.subRegion} className="flex-row items-center justify-between">
                    <AppText variant="caption" color="mutedForeground">
                      {t(`muscleSubRegion.${sub.subRegion}`)}
                    </AppText>
                    <AppText variant="caption" color="mutedForeground">
                      {t("activities.report.subRegionSummary", {
                        planned: String(sub.plannedWeeklySets),
                        executed: String(sub.executedWeeklySets),
                      })}
                    </AppText>
                  </View>
                ))}
              </View>
            )}
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}
