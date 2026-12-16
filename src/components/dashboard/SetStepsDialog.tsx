import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Modal, Pressable, TextInput, View } from "react-native";
import { setSteps } from "@/api/dailyMetrics";
import { ApiError } from "@/api/client";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { NUMERIC_KEYBOARD_ACCESSORY_ID } from "@/components/ui/NumericKeyboardAccessory";
import { useLocale } from "@/i18n";
import { toDateOnlyString } from "@/lib/date-utils";
import { colors } from "@/theme/colors";
import { textStyles } from "@/theme/typography";

const MAX_STEPS = 200000;

type SetStepsDialogProps = {
  onOpenChange: (open: boolean) => void;
  date: string;
  currentSteps: number | null;
  onSaved: () => void;
};

export function SetStepsDialog({ onOpenChange, date, currentSteps, onSaved }: SetStepsDialogProps) {
  const { t } = useLocale();
  const [steps, setStepsValue] = useState(currentSteps != null ? String(currentSteps) : "");

  const mutation = useMutation({
    mutationFn: (value: number) => setSteps(value, date),
    onSuccess: () => {
      onSaved();
      onOpenChange(false);
    },
  });

  const isToday = date === toDateOnlyString(new Date());
  const stepsNumber = Number(steps);
  const isValid = steps !== "" && Number.isInteger(stepsNumber) && stepsNumber >= 0 && stepsNumber <= MAX_STEPS;

  function handleSave() {
    if (!isValid) return;
    if (stepsNumber === currentSteps) {
      onOpenChange(false);
      return;
    }
    mutation.mutate(stepsNumber);
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => onOpenChange(false)}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-6" onPress={() => onOpenChange(false)}>
        <Pressable onPress={() => {}} className="w-full gap-4 rounded-md bg-card p-4">
          <View className="gap-1">
            <AppText variant="headingMd">{t("setStepsDialog.title")}</AppText>
            <AppText variant="bodySm" color="mutedForeground">
              {t(isToday ? "setStepsDialog.description" : "setStepsDialog.descriptionOtherDay")}
            </AppText>
          </View>

          <View className="flex-row items-center gap-3">
            <TextInput
              value={steps}
              onChangeText={(text) => setStepsValue(text.replace(/[^0-9]/g, ""))}
              onSubmitEditing={handleSave}
              keyboardType="number-pad"
              inputAccessoryViewID={NUMERIC_KEYBOARD_ACCESSORY_ID}
              autoFocus
              className="flex-1 rounded-md border border-input px-3 py-2.5"
              style={[textStyles.bodyMd, { color: colors.foreground }]}
            />
            <AppText variant="bodySm" color="mutedForeground">
              {t("setStepsDialog.unit")}
            </AppText>
          </View>

          {mutation.isError && (
            <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
              {mutation.error instanceof ApiError ? mutation.error.message : t("setStepsDialog.genericError")}
            </AppText>
          )}

          <View className="flex-row justify-end gap-3">
            <Button label={t("common.cancel")} variant="ghost" onPress={() => onOpenChange(false)} />
            <Button
              label={mutation.isPending ? t("common.saving") : t("common.save")}
              onPress={handleSave}
              disabled={!isValid || mutation.isPending}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
