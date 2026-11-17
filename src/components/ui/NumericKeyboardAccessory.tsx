import { InputAccessoryView, Keyboard, Platform, Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { useLocale } from "@/i18n";

export const NUMERIC_KEYBOARD_ACCESSORY_ID = "scramblee-numeric-keyboard-accessory";

export function NumericKeyboardAccessory() {
  const { t } = useLocale();

  if (Platform.OS !== "ios") return null;

  return (
    <InputAccessoryView nativeID={NUMERIC_KEYBOARD_ACCESSORY_ID}>
      <View
        className="flex-row justify-end border-t border-border bg-card px-3 py-2"
      >
        <Pressable onPress={() => Keyboard.dismiss()} className="px-2 py-1">
          <AppText variant="label" color="primary">
            {t("common.done")}
          </AppText>
        </Pressable>
      </View>
    </InputAccessoryView>
  );
}

export const NUMERIC_KEYBOARD_TYPES = new Set(["decimal-pad", "numeric", "number-pad"]);
