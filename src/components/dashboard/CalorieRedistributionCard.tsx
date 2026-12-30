import { useState } from "react";
import { router } from "expo-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Modal, Pressable, View } from "react-native";
import {
  cancelCalorieRedistribution,
  declineCalorieRedistribution,
} from "@/api/calorieRedistribution";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { CalorieRedistributionSheet } from "@/components/dashboard/CalorieRedistributionSheet";
import { useLocale } from "@/i18n";
import { formatNumber } from "@/lib/format-number";
import type {
  ActiveCalorieRedistribution,
  CalorieRedistributionSuggestion,
} from "@/types/calorieRedistribution";

type CalorieRedistributionCardProps = {
  date: string;
  suggestion: CalorieRedistributionSuggestion | null | undefined;
  active: ActiveCalorieRedistribution | undefined;
};

export function CalorieRedistributionCard({
  date,
  suggestion,
  active,
}: CalorieRedistributionCardProps) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const [sheetOpen, setSheetOpen] = useState(false);
  // Tracks which exact suggestion (source day + deviation) the user has
  // already dismissed/acted on, instead of a plain boolean -- this
  // component stays mounted across tab switches, so a plain "dismissed"
  // flag would stay true forever and the banner would never come back
  // even after editing yesterday's log flips a deficit into a surplus
  // (or changes the amount), which recomputes the suggestion with a
  // different signature.
  const [dismissedSignature, setDismissedSignature] = useState<string | null>(null);
  const [undoConfirmOpen, setUndoConfirmOpen] = useState(false);

  const cancelMutation = useMutation({
    mutationFn: (id: string) => cancelCalorieRedistribution(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["calorie-redistribution-active"] });
      void queryClient.invalidateQueries({
        queryKey: ["calorie-redistribution-suggestion"],
      });
    },
  });

  const declineMutation = useMutation({
    mutationFn: () => declineCalorieRedistribution(date),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["calorie-redistribution-suggestion"],
      });
    },
  });

  function dismiss() {
    if (suggestion?.suggested) {
      setDismissedSignature(`${suggestion.sourceDate}:${suggestion.deviationKcal}`);
    }
  }

  function handleDecline() {
    dismiss();
    declineMutation.mutate();
  }

  function handleCompleteLog(sourceDate: string) {
    dismiss();
    router.push({ pathname: "/diario", params: { day: sourceDate } });
  }

  let activeContent: React.ReactNode = null;
  if (active) {
    const isReduction = active.perDayDeltaKcal < 0;
    const sign = isReduction ? "-" : "+";
    activeContent = (
      <>
        <Card className="flex-row items-center justify-between gap-3">
          <AppText variant="bodySm" className="flex-1">
            {t("dashboard.remainingCalories.redistributionNote", {
              value: `${sign}${formatNumber(Math.abs(active.perDayDeltaKcal))}`,
            })}
          </AppText>
          <Button
            label={t("dashboard.remainingCalories.redistributionUndo")}
            variant="ghost"
            size="sm"
            disabled={cancelMutation.isPending}
            onPress={() => setUndoConfirmOpen(true)}
          />
        </Card>

        <ConfirmDialog
          open={undoConfirmOpen}
          onOpenChange={setUndoConfirmOpen}
          title={t("dashboard.remainingCalories.redistributionUndoConfirmTitle")}
          description={t(
            "dashboard.remainingCalories.redistributionUndoConfirmDescription",
          )}
          confirmLabel={t("dashboard.remainingCalories.redistributionUndo")}
          onConfirm={() => cancelMutation.mutate(active.id)}
        />
      </>
    );
  }

  if (!suggestion?.suggested || suggestion.alreadyDecided) {
    return activeContent;
  }

  const isSurplus = suggestion.deviationKcal > 0;
  const suggestionSignature = `${suggestion.sourceDate}:${suggestion.deviationKcal}`;
  const announcementVisible = dismissedSignature !== suggestionSignature;

  return (
    <>
      {activeContent}
      <Modal
        visible={announcementVisible}
        transparent
        animationType="fade"
        onRequestClose={handleDecline}
      >
        <Pressable
          className="flex-1 items-center justify-center bg-black/50 px-6"
          onPress={handleDecline}
        >
          <Pressable onPress={() => {}} className="w-full gap-6 rounded-md bg-card p-4">
            <AppText variant="headingMd">
              {t(
                isSurplus
                  ? "calorieRedistribution.bannerTitleSurplus"
                  : "calorieRedistribution.bannerTitleDeficit",
              )}
            </AppText>

            <View className="flex-row items-center justify-between rounded-md bg-muted p-3">
              <AppText variant="bodySm" color="mutedForeground">
                {t(
                  isSurplus
                    ? "calorieRedistribution.extraKcalLabel"
                    : "calorieRedistribution.missingKcalLabel",
                )}
              </AppText>
              <View className="flex-row items-baseline gap-1">
                <AppText variant="numberMd">
                  {formatNumber(Math.abs(suggestion.deviationKcal))}
                </AppText>
                <AppText variant="caption" color="mutedForeground">
                  kcal
                </AppText>
              </View>
            </View>

            <AppText variant="bodySm" color="mutedForeground">
              {t(
                isSurplus
                  ? "calorieRedistribution.bannerDescriptionSurplus"
                  : "calorieRedistribution.bannerDescriptionDeficit",
              )}
            </AppText>

            <View className="gap-4">
              <Button
                label={t("calorieRedistribution.bannerAction")}
                className="w-full"
                variant="primary"
                onPress={() => {
                  dismiss();
                  setSheetOpen(true);
                }}
              />
              {!isSurplus && (
                <Button
                  label={t("calorieRedistribution.bannerCompleteLog")}
                  variant="secondary"
                  className="w-full"
                  onPress={() => handleCompleteLog(suggestion.sourceDate)}
                />
              )}
              <Button
                label={t("calorieRedistribution.bannerDismiss")}
                variant="ghost"
                className="w-full"
                onPress={handleDecline}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <CalorieRedistributionSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        date={date}
        suggestion={suggestion}
        onApplied={dismiss}
        onDecline={handleDecline}
      />
    </>
  );
}
