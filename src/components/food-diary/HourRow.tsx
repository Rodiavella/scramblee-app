import { Plus } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { useLocale } from "@/i18n";
import { formatNumber } from "@/lib/format-number";
import { nutritionFromLog, sumNutrition } from "@/lib/nutrition";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import type { FoodLog } from "@/types/foodLog";

type HourRowProps = {
  hour: number;
  logs: FoodLog[];
  isToday: boolean;
  currentHour: number;
  onOpen: () => void;
  onEditLog: (log: FoodLog) => void;
};

/**
 * Ported from fitmate-frontend's food-diary/page.tsx HourRow. Tapping an
 * empty hour or "+ Adicionar" (onOpen) and tapping a logged item
 * (onEditLog) are both no-ops for now — there's no equivalent of the
 * web's /food-diary/log (search/scan/create) screen or the edit/portion
 * sheet on mobile yet. Documented as a pending gap rather than invented,
 * same "no fake destinations" call made for GoalTrendCard/WeeklyWorkoutsCard.
 */
export function HourRow({
  hour,
  logs,
  isToday,
  currentHour,
  onOpen,
  onEditLog,
}: HourRowProps) {
  const { t } = useLocale();
  const isCurrentHour = isToday && hour === currentHour;
  const isFuture = isToday && hour > currentHour;
  const hourLogs = [...logs].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );
  const hourTotal =
    hourLogs.length > 0 ? sumNutrition(hourLogs.map(nutritionFromLog)) : null;

  return (
    <View
      className={[
        "gap-2 border-t py-2",
        isCurrentHour ? "border-t-2 border-primary" : "border-border",
        isFuture ? "opacity-50" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <View className="flex-row items-start gap-3">
        <AppText
          variant="label"
          color={isCurrentHour ? "primary" : "foreground"}
          style={{ width: 52, paddingTop: 4 }}
        >
          {String(hour).padStart(2, "0")}:00
        </AppText>

        <View className="min-w-0 flex-1">
          {hourLogs.length === 0 ? (
            <Pressable
              onPress={onOpen}
              className="min-h-6 flex-row items-center justify-between gap-2"
            >
              <AppText variant="bodySm" color="mutedForeground">
                {isCurrentHour ? t("foodDiary.logNow") : ""}
              </AppText>
              <Plus size={16} color={colors.mutedForeground} />
            </Pressable>
          ) : (
            <Card className="gap-2">
              {isCurrentHour && (
                <View className="self-start rounded-full bg-primary px-2 py-0.5">
                  <AppText
                    variant="caption"
                    color="primaryForeground"
                    style={{ fontFamily: fontFamily.bold }}
                  >
                    {t("foodDiary.now")}
                  </AppText>
                </View>
              )}

              <View className="gap-1.5">
                {hourLogs.map((log) => (
                  <Pressable
                    key={log.id}
                    onPress={() => onEditLog(log)}
                    className="flex-row items-center justify-between gap-2"
                  >
                    <AppText
                      variant="bodyMd"
                      numberOfLines={1}
                      className="min-w-0 flex-1"
                    >
                      {log.food.name}
                    </AppText>
                    <AppText
                      variant="bodySm"
                      color="mutedForeground"
                      className="shrink-0"
                    >
                      {formatNumber(log.calories)} kcal
                    </AppText>
                  </Pressable>
                ))}
              </View>

              <View className="flex-row items-center justify-between gap-2 border-t border-border pt-2">
                <AppText variant="caption" color="mutedForeground">
                  {hourTotal != null ? formatNumber(hourTotal.calories) : 0} kcal
                </AppText>
                <Pressable onPress={onOpen}>
                  <AppText
                    variant="label"
                    color="primary"
                    style={{ fontFamily: fontFamily.bold }}
                  >
                    + {t("common.add")}
                  </AppText>
                </Pressable>
              </View>
            </Card>
          )}
        </View>
      </View>
    </View>
  );
}
