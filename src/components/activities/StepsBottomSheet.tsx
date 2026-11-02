import { useRef, useState, type ComponentRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { TextInput, View } from "react-native";
import { useAuth } from "@/auth/AuthContext";
import { AppText } from "@/components/ui/AppText";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { ApiError } from "@/api/client";
import { setSteps } from "@/api/dailyMetrics";
import { useLocale } from "@/i18n";
import { toDateOnlyString } from "@/lib/date-utils";
import { formatDayLabel } from "@/lib/locale";
import { sanitizeIntegerInput } from "@/lib/decimal-input";
import { colors } from "@/theme/colors";
import { fontFamily, textStyles } from "@/theme/typography";

const MAX_STEPS = 200000;
const STRIDE_LENGTH_HEIGHT_RATIO = 0.415;
const NET_WALKING_KCAL_PER_KG_PER_KM = 0.5;

type StepsBottomSheetProps = {
  day: Date;
  onOpenChange: (open: boolean) => void;
  currentSteps: number | null;
  onSaved: () => void;
};

/**
 * Ported from fitmate-frontend's components/activities/steps-bottom-sheet.tsx
 * — day-aware (any day in range), deliberately separate from the
 * Dashboard's SetStepsDialog (always-today), same split as the web.
 */
export function StepsBottomSheet({ day, onOpenChange, currentSteps, onSaved }: StepsBottomSheetProps) {
  const { user } = useAuth();
  const { locale, t } = useLocale();
  const [steps, setStepsValue] = useState(currentSteps != null ? String(currentSteps) : "");
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const dateStr = toDateOnlyString(day);

  const mutation = useMutation({
    mutationFn: (value: number) => setSteps(value, dateStr),
    onSuccess: () => {
      onSaved();
      onOpenChange(false);
    },
  });

  const stepsNumber = steps === "" ? null : Number(steps);
  const inRange = stepsNumber != null && stepsNumber >= 0 && stepsNumber <= MAX_STEPS;
  const sameAsSaved = stepsNumber != null && stepsNumber === currentSteps;
  const isValid = inRange && !sameAsSaved;

  const includeInExpenditure = user?.preference?.includeStepsInExpenditure ?? true;
  const effect =
    inRange && user && stepsNumber != null
      ? (() => {
          const strideKm = (user.height * STRIDE_LENGTH_HEIGHT_RATIO) / 100 / 1000;
          const distanceKm = stepsNumber * strideKm;
          const kcal = Math.round(NET_WALKING_KCAL_PER_KG_PER_KM * user.weight * distanceKm);
          return { distanceKm, kcal };
        })()
      : null;

  function handleSave() {
    if (!isValid || stepsNumber == null) return;
    mutation.mutate(stepsNumber);
  }

  return (
    <BottomSheet open onOpenChange={onOpenChange} onShow={() => inputRef.current?.focus()}>
      <AppText variant="headingMd">{t("activities.stepsSheet.title", { day: formatDayLabel(day, locale, t) })}</AppText>

      <View className="flex-row items-baseline justify-center gap-2 rounded-md border border-input px-3 py-2">
        <TextInput
          ref={inputRef}
          keyboardType="number-pad"
          value={steps}
          onChangeText={(text) => {
            const next = sanitizeIntegerInput(text);
            if (next !== null) setStepsValue(next);
          }}
          onSubmitEditing={handleSave}
          style={[textStyles.numberLg, { color: colors.foreground, textAlign: "center", width: "64%" }]}
        />
        <AppText variant="label" color="mutedForeground" style={{ fontFamily: fontFamily.bold }}>
          {t("activities.stepsSheet.unit")}
        </AppText>
      </View>

      {stepsNumber != null && !inRange && (
        <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
          {t("activities.stepsSheet.rangeError")}
        </AppText>
      )}

      <AppText variant="caption" color="mutedForeground">
        {t("activities.stepsSheet.description")}
      </AppText>

      {effect && (
        <View className="flex-row items-center justify-between rounded-md bg-muted p-3">
          {includeInExpenditure ? (
            <>
              <AppText variant="caption" color="mutedForeground">
                ≈ {effect.distanceKm.toFixed(1)} km
              </AppText>
              <AppText variant="bodySm" style={{ fontFamily: fontFamily.semibold }}>
                {t("activities.stepsSheet.effectCalories", { kcal: String(effect.kcal) })}
              </AppText>
            </>
          ) : (
            <AppText variant="caption" color="mutedForeground">
              {t("activities.stepsSheet.effectDisabled")}
            </AppText>
          )}
        </View>
      )}

      {mutation.error && (
        <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
          {mutation.error instanceof ApiError ? mutation.error.message : t("activities.stepsSheet.genericError")}
        </AppText>
      )}

      <Button
        label={mutation.isPending ? t("common.saving") : t("common.save")}
        disabled={!isValid || mutation.isPending}
        onPress={handleSave}
      />
      {sameAsSaved && (
        <AppText variant="caption" color="mutedForeground" style={{ textAlign: "center" }}>
          {t("activities.stepsSheet.sameValue")}
        </AppText>
      )}
    </BottomSheet>
  );
}
