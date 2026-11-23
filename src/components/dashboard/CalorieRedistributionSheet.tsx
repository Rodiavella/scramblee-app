import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Minus, Plus } from "lucide-react-native";
import { Modal, Pressable, View } from "react-native";
import { ApiError } from "@/api/client";
import {
  createCalorieRedistribution,
  getCalorieRedistributionSuggestion,
} from "@/api/calorieRedistribution";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { useLocale } from "@/i18n";
import { formatNumber } from "@/lib/format-number";
import { colors } from "@/theme/colors";
import type { CalorieRedistributionSuggestion } from "@/types/calorieRedistribution";

type CalorieRedistributionSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  date: string;
  suggestion: CalorieRedistributionSuggestion & { suggested: true };
  onApplied: () => void;
  onDecline: () => void;
};

export function CalorieRedistributionSheet({
  open,
  onOpenChange,
  date,
  suggestion,
  onApplied,
  onDecline,
}: CalorieRedistributionSheetProps) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const [daysToSpread, setDaysToSpread] = useState(suggestion.daysToSpread);

  const previewQuery = useQuery({
    queryKey: ["calorie-redistribution-preview", date, daysToSpread],
    queryFn: () => getCalorieRedistributionSuggestion(date, daysToSpread),
    enabled: open,
  });
  const preview = previewQuery.data?.suggested ? previewQuery.data : suggestion;
  const isSurplus = preview.deviationKcal > 0;
  const exceedsSafeRange = isSurplus
    ? preview.adjustedGoalKcal < preview.floorKcal
    : preview.adjustedGoalKcal > preview.ceilingKcal;

  const mutation = useMutation({
    mutationFn: () => createCalorieRedistribution(date, daysToSpread),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["calorie-redistribution-active"] });
      void queryClient.invalidateQueries({
        queryKey: ["calorie-redistribution-suggestion"],
      });
      onApplied();
      onOpenChange(false);
    },
  });

  function adjustDays(delta: number) {
    setDaysToSpread((current) =>
      Math.min(suggestion.daysAvailable, Math.max(1, current + delta)),
    );
  }

  function handleDismiss() {
    onDecline();
    onOpenChange(false);
  }

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={handleDismiss}
    >
      <Pressable
        className="flex-1 items-center justify-center bg-black/50 px-6"
        onPress={handleDismiss}
      >
        <Pressable onPress={() => {}} className="w-full gap-4 rounded-md bg-card p-4">
          <AppText variant="headingMd">
            {t(
              isSurplus
                ? "calorieRedistribution.sheetTitleSurplus"
                : "calorieRedistribution.sheetTitleDeficit",
            )}
          </AppText>

          <View className="gap-2">
            <AppText variant="bodySm" color="mutedForeground">
              {t("calorieRedistribution.daysLabel")}
            </AppText>
            <View className="flex-row items-center justify-center gap-4">
              <Pressable
                accessibilityRole="button"
                disabled={daysToSpread <= 1}
                onPress={() => adjustDays(-1)}
                className="size-9 items-center justify-center rounded-full bg-muted"
                style={daysToSpread <= 1 ? { opacity: 0.3 } : undefined}
              >
                <Minus size={16} color={colors.foreground} />
              </Pressable>
              <AppText variant="numberMd">
                {t("calorieRedistribution.daysValue", { count: String(daysToSpread) })}
              </AppText>
              <Pressable
                accessibilityRole="button"
                disabled={daysToSpread >= suggestion.daysAvailable}
                onPress={() => adjustDays(1)}
                className="size-9 items-center justify-center rounded-full bg-muted"
                style={daysToSpread >= suggestion.daysAvailable ? { opacity: 0.3 } : undefined}
              >
                <Plus size={16} color={colors.foreground} />
              </Pressable>
            </View>
          </View>

          <View className="flex-row items-center justify-between rounded-md bg-muted p-3">
            <AppText variant="bodySm" color="mutedForeground">
              {t("calorieRedistribution.previewAdjustedGoal")}
            </AppText>
            <View className="flex-row items-baseline gap-1">
              <AppText variant="numberMd">{formatNumber(preview.adjustedGoalKcal)}</AppText>
              <AppText variant="caption" color="mutedForeground">
                kcal
              </AppText>
            </View>
          </View>

          {exceedsSafeRange && (
            <AppText variant="caption" color="mutedForeground">
              {t(
                isSurplus
                  ? "calorieRedistribution.safetyWarningSurplus"
                  : "calorieRedistribution.safetyWarningDeficit",
                {
                  value: formatNumber(
                    isSurplus ? preview.floorKcal : preview.ceilingKcal,
                  ),
                },
              )}
            </AppText>
          )}

          {mutation.isError && (
            <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
              {mutation.error instanceof ApiError
                ? mutation.error.message
                : t("calorieRedistribution.genericError")}
            </AppText>
          )}

          <View className="flex-row justify-end gap-3">
            <Button label={t("calorieRedistribution.bannerDismiss")} variant="ghost" onPress={handleDismiss} />
            <Button
              label={mutation.isPending ? t("calorieRedistribution.applying") : t("calorieRedistribution.apply")}
              disabled={mutation.isPending}
              onPress={() => mutation.mutate()}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
