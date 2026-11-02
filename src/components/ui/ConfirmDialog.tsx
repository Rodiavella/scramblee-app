import { Modal, Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { useLocale } from "@/i18n";

type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  destructive?: boolean;
  confirmDisabled?: boolean;
};

/**
 * Generic replacement for the web's AlertDialog (title+description+Cancel+
 * Action), used across the activities screens for every delete/discard
 * confirmation. Same centered-fade Modal pattern already used for
 * InfoTip/AddWaterDialog.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
  destructive = true,
  confirmDisabled = false,
}: ConfirmDialogProps) {
  const { t } = useLocale();

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => onOpenChange(false)}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-6" onPress={() => onOpenChange(false)}>
        <Pressable onPress={() => {}} className="w-full gap-4 rounded-md bg-card p-4">
          <View className="gap-1">
            <AppText variant="headingMd">{title}</AppText>
            <AppText variant="bodySm" color="mutedForeground">
              {description}
            </AppText>
          </View>
          <View className="flex-row justify-end gap-3">
            <Button label={t("common.cancel")} variant="ghost" onPress={() => onOpenChange(false)} />
            <Button
              label={confirmLabel}
              variant={destructive ? "destructive" : "primary"}
              disabled={confirmDisabled}
              onPress={() => {
                onConfirm();
                onOpenChange(false);
              }}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
