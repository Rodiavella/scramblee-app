import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Modal, Pressable, TextInput, View } from "react-native";
import { addWater } from "@/api/dailyMetrics";
import { ApiError } from "@/api/client";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { NUMERIC_KEYBOARD_ACCESSORY_ID } from "@/components/ui/NumericKeyboardAccessory";
import { useLocale } from "@/i18n";
import { colors } from "@/theme/colors";
import { textStyles } from "@/theme/typography";

type AddWaterDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  date: string;
  onAdded: () => void;
};

/**
 * Ported from the web's AddWaterDialog. Simplified: the web version uses
 * a caret-preserving "thousands input" that formats with dots while
 * typing — this just strips non-digits, no live formatting. Water
 * amounts are small enough (a few thousand mL at most) that this isn't
 * a real loss, and it avoids porting that formatting logic for one field.
 */
export function AddWaterDialog({
  open,
  onOpenChange,
  date,
  onAdded,
}: AddWaterDialogProps) {
  const { t } = useLocale();
  const [amount, setAmount] = useState("");

  const mutation = useMutation({
    mutationFn: (amountMl: number) => addWater(amountMl, date),
    onSuccess: () => {
      onAdded();
      onOpenChange(false);
      setAmount("");
    },
  });

  const amountNumber = Number(amount) || 0;

  function handleAdd() {
    if (amountNumber <= 0) return;
    mutation.mutate(amountNumber);
  }

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={() => onOpenChange(false)}
    >
      <Pressable
        className="flex-1 items-center justify-center bg-black/50 px-6"
        onPress={() => onOpenChange(false)}
      >
        <Pressable
          onPress={() => {}}
          className="w-full gap-4 rounded-md bg-card p-4"
        >
          <View className="gap-1">
            <AppText variant="headingMd">{t("addWaterDialog.title")}</AppText>
            <AppText variant="bodySm" color="mutedForeground">
              {t("addWaterDialog.description")}
            </AppText>
          </View>

          <View className="flex-row items-center gap-3">
            <TextInput
              value={amount}
              onChangeText={(text) => setAmount(text.replace(/[^0-9]/g, ""))}
              keyboardType="number-pad"
              inputAccessoryViewID={NUMERIC_KEYBOARD_ACCESSORY_ID}
              autoFocus
              className="flex-1 rounded-md border border-input px-3 py-2.5"
              style={[textStyles.bodyMd, { color: colors.foreground }]}
            />
            <AppText variant="bodySm" color="mutedForeground">
              {t("addWaterDialog.unit")}
            </AppText>
          </View>

          {mutation.isError && (
            <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
              {mutation.error instanceof ApiError
                ? mutation.error.message
                : t("addWaterDialog.genericError")}
            </AppText>
          )}

          <View className="flex-row justify-end gap-3">
            <Button
              label={t("addWaterDialog.cancel")}
              variant="ghost"
              onPress={() => onOpenChange(false)}
            />
            <Button
              label={
                mutation.isPending
                  ? t("addWaterDialog.adding")
                  : t("addWaterDialog.add")
              }
              onPress={handleAdd}
              disabled={amountNumber <= 0 || mutation.isPending}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
