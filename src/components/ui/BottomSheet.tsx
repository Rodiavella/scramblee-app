import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/theme/colors";

type BottomSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
  /** Fires once the native slide-up animation finishes — use it to
   * autofocus an input without the keyboard racing the animation. */
  onShow?: () => void;
};

/**
 * Generic sheet sliding up from the bottom — the native equivalent of the
 * web's BottomSheet (components/ui/bottom-sheet.tsx), which this app reuses
 * for the portion pickers and the create-food duplicates sheet. Built on
 * Modal (animationType="slide" is RN's native slide-from-bottom transition)
 * rather than a gesture-driven library, same "no fake affordances" call as
 * elsewhere — no drag-to-dismiss, just backdrop tap / content scroll.
 */
export function BottomSheet({ open, onOpenChange, children, onShow }: BottomSheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={() => onOpenChange(false)}
      onShow={onShow}
    >
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable
          className="flex-1 justify-end bg-black/50"
          onPress={() => onOpenChange(false)}
        >
          <Pressable onPress={() => {}} style={{ maxHeight: "85%" }}>
            <View
              className="rounded-t-lg bg-card"
              style={{ paddingBottom: insets.bottom + 16 }}
            >
              <View className="items-center py-3">
                <View
                  style={{
                    width: 36,
                    height: 4,
                    borderRadius: 2,
                    backgroundColor: colors.border,
                  }}
                />
              </View>
              <ScrollView
                contentContainerClassName="gap-4 px-4 pb-2"
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets
              >
                {children}
              </ScrollView>
            </View>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}
