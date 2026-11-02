import { useState } from "react";
import { Info } from "lucide-react-native";
import { Modal, Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { colors } from "@/theme/colors";

type InfoTipProps = {
  label: string;
  children: string;
};

/**
 * Tap-to-reveal equivalent of the web's hover Popover (`components/ui/
 * info-tip.tsx`) — there's no hover on a touchscreen. Reuses the same
 * Modal + backdrop-Pressable pattern already established for dialogs
 * (AddWaterDialog/SetStepsDialog) instead of anchoring a floating popup
 * to the icon's exact position, which RN has no built-in primitive for.
 */
export function InfoTip({ label, children }: InfoTipProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => setOpen(true)}
        className="size-5 items-center justify-center rounded-full active:bg-accent"
      >
        <Info size={14} color={colors.mutedForeground} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          className="flex-1 items-center justify-center bg-black/50 px-6"
          onPress={() => setOpen(false)}
        >
          <View className="max-w-72 rounded-md bg-foreground px-3 py-2.5">
            <AppText variant="bodySm" color="background">
              {children}
            </AppText>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}
