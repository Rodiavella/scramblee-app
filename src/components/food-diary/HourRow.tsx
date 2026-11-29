import type { ComponentRef } from "react";
import { Plus } from "lucide-react-native";
import { Pressable, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { MacroDot } from "@/components/ui/MacroDot";
import { DraggableLogRow } from "@/components/food-diary/DraggableLogRow";
import { useLocale } from "@/i18n";
import { formatNumber } from "@/lib/format-number";
import type { Macro } from "@/lib/macros";
import { compareFoodLogOrder, nutritionFromLog, sumNutrition } from "@/lib/nutrition";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import type { FoodLog } from "@/types/foodLog";

const MACROS: Macro[] = ["protein", "carbs", "fat"];

function DropGapPlaceholder() {
  const { t } = useLocale();

  return (
    <Animated.View
      entering={FadeIn.duration(120)}
      exiting={FadeOut.duration(120)}
      className="items-center justify-center rounded-md border border-dashed border-primary py-2"
    >
      <AppText variant="caption" color="primary">
        {t("foodDiary.dropHereHint")}
      </AppText>
    </Animated.View>
  );
}

type HourRowProps = {
  hour: number;
  logs: FoodLog[];
  isToday: boolean;
  currentHour: number;
  onOpen: () => void;
  onEditLog: (log: FoodLog) => void;
  onLongPressLog: (log: FoodLog) => void;
  onDragStart: () => void;
  onDragOver: (absoluteY: number) => void;
  onDragEnd: () => void;
  onDropLog: (log: FoodLog) => void;
  onRegisterLogRowRef: (logId: string, node: ComponentRef<typeof View> | null) => void;
  dropInsertIndex: number | null;
};

export function HourRow({
  hour,
  logs,
  isToday,
  currentHour,
  onOpen,
  onEditLog,
  onLongPressLog,
  onDragStart,
  onDragOver,
  onDragEnd,
  onDropLog,
  onRegisterLogRowRef,
  dropInsertIndex,
}: HourRowProps) {
  const { t } = useLocale();
  const isCurrentHour = isToday && hour === currentHour;
  const isFuture = isToday && hour > currentHour;
  const hourLogs = [...logs].sort(compareFoodLogOrder);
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

        <View className="min-w-0 flex-1 gap-1.5">
          {hourLogs.length === 0 ? (
            <>
              {dropInsertIndex === 0 && <DropGapPlaceholder />}
              <Pressable
                onPress={onOpen}
                className="min-h-6 flex-row items-center justify-between gap-2"
              >
                <AppText variant="bodySm" color="mutedForeground">
                  {isCurrentHour ? t("foodDiary.logNow") : ""}
                </AppText>
                <Plus size={16} color={colors.mutedForeground} />
              </Pressable>
            </>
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
                {hourLogs.map((log, index) => (
                  <View key={log.id}>
                    {dropInsertIndex === index && <DropGapPlaceholder />}
                    <View ref={(node) => onRegisterLogRowRef(log.id, node)} collapsable={false}>
                      <DraggableLogRow
                        log={log}
                        onEdit={() => onEditLog(log)}
                        onLongPressMenu={() => onLongPressLog(log)}
                        onDragStart={onDragStart}
                        onDragOver={onDragOver}
                        onDragEnd={onDragEnd}
                        onDrop={() => onDropLog(log)}
                      />
                    </View>
                  </View>
                ))}
                {dropInsertIndex === hourLogs.length && <DropGapPlaceholder />}
              </View>

              <View className="gap-1 border-t border-border pt-2">
                <View className="flex-row items-center justify-between gap-2">
                  <AppText variant="caption" color="mutedForeground">
                    {hourTotal != null ? formatNumber(hourTotal.calories) : 0}{" "}
                    kcal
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
                {hourTotal != null && (
                  <View className="flex-row items-center gap-3">
                    {MACROS.map((macro) => (
                      <View
                        key={macro}
                        className="flex-row items-center gap-1"
                      >
                        <MacroDot macro={macro} />
                        <AppText variant="caption" color="mutedForeground">
                          {t(`dashboard.macros.initials.${macro}`)}{" "}
                          {formatNumber(hourTotal[macro])}g
                        </AppText>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </Card>
          )}
        </View>
      </View>
    </View>
  );
}
