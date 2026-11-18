import { router } from "expo-router";
import { Check, ChevronRight, Plus } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useLocale } from "@/i18n";
import { toDateOnlyString } from "@/lib/date-utils";
import { colors } from "@/theme/colors";
import { textStyles } from "@/theme/typography";
import type { Activity } from "@/types/activity";
import type { WorkoutSessionSummary } from "@/types/workoutSession";

const WEEKDAY_LETTERS = ["S", "T", "Q", "Q", "S", "S", "D"];

type WeeklyWorkoutsCardProps = {
  sessions: WorkoutSessionSummary[];
  activities: Activity[];
  planned: number | null;
  hidden: boolean;
  onDismiss: () => void;
};

function startOfWeek(today: Date): Date {
  const start = new Date(today);
  start.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  return start;
}

export function WeeklyWorkoutsCard({
  sessions,
  activities,
  planned,
  hidden,
  onDismiss,
}: WeeklyWorkoutsCardProps) {
  const { t } = useLocale();
  const today = new Date();
  const todayKey = toDateOnlyString(today);
  const weekStart = startOfWeek(today);

  const trainedKeys = new Set([
    ...sessions.map((session) => toDateOnlyString(new Date(session.date))),
    ...activities.map((activity) => toDateOnlyString(new Date(activity.date))),
  ]);

  const week = WEEKDAY_LETTERS.map((letter, index) => {
    const day = new Date(weekStart);
    day.setDate(weekStart.getDate() + index);
    const key = toDateOnlyString(day);
    return {
      letter,
      key,
      isToday: key === todayKey,
      isFuture: key > todayKey,
      trained: trainedKeys.has(key),
    };
  });

  const trainedCount = week.filter((day) => day.trained).length;
  const plannedCount = planned ?? 0;
  const hasAnyWorkoutActivity = sessions.length > 0 || activities.length > 0 || plannedCount > 0;

  if (hidden) return null;

  if (!hasAnyWorkoutActivity) {
    return (
      <Card className="gap-3">
        <AppText variant="caption" color="mutedForeground">
          {t("dashboard.weeklyWorkouts.title")}
        </AppText>
        <AppText variant="bodySm">{t("dashboard.weeklyWorkouts.empty")}</AppText>
        <View className="flex-row items-center justify-between gap-3">
          <Button
            label={t("dashboard.weeklyWorkouts.create")}
            variant="secondary"
            icon={<Plus size={16} color={colors.foreground} />}
            onPress={() => {}}
          />
          <Button
            label={t("dashboard.weeklyWorkouts.dismiss")}
            variant="ghost"
            onPress={onDismiss}
          />
        </View>
      </Card>
    );
  }

  return (
    <Pressable onPress={() => router.push("/exercicios")}>
      <Card className="gap-3">
        <View className="flex-row items-center justify-between">
          <AppText variant="caption" color="mutedForeground">
            {t("dashboard.weeklyWorkouts.title")}
          </AppText>
          <ChevronRight size={16} color={colors.mutedForeground} />
        </View>

        <View className="flex-row items-baseline gap-2">
          <AppText variant="numberLg">{trainedCount}</AppText>
          {plannedCount > 0 && (
            <AppText variant="label" color="mutedForeground">
              {t("dashboard.weeklyWorkouts.ofPlanned", {
                count: String(plannedCount),
              })}
            </AppText>
          )}
        </View>

        <View className="flex-row justify-between">
          {week.map((day) => (
            <View key={day.key} className="items-center gap-1.5">
              <View
                className="size-[30px] items-center justify-center rounded-full"
                style={
                  day.trained
                    ? { backgroundColor: colors.workouts }
                    : day.isToday
                      ? {
                          borderWidth: 1.5,
                          borderColor: colors.foreground,
                        }
                      : day.isFuture
                        ? {
                            borderWidth: 1.5,
                            borderColor: colors.border,
                            borderStyle: "dashed",
                          }
                        : { backgroundColor: colors.muted }
                }
              >
                {day.trained && <Check size={16} color={colors.background} />}
              </View>
              <AppText
                variant="caption"
                color={day.isToday ? "foreground" : "mutedForeground"}
                style={day.isToday ? { fontFamily: textStyles.button.fontFamily } : undefined}
              >
                {day.letter}
              </AppText>
            </View>
          ))}
        </View>
      </Card>
    </Pressable>
  );
}
