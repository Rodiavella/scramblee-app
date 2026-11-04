import { InputAccessoryView, Keyboard, Platform, Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { useLocale } from "@/i18n";

/**
 * iOS's decimal-pad/number-pad/numeric keyboards have no built-in way to
 * dismiss themselves (unlike the default keyboard's Return key) — this is
 * the classic InputAccessoryView fix: one bar, shared by every numeric
 * TextInput in the app via the same nativeID, with a "Concluir" button
 * that just calls Keyboard.dismiss(). Mounted once in the root layout;
 * TextField wires inputAccessoryViewID to this automatically for numeric
 * keyboardTypes (see TextField.tsx), and other raw TextInputs opt in by
 * passing NUMERIC_KEYBOARD_ACCESSORY_ID themselves.
 *
 * Android's numeric keyboards already have an implicit way to close
 * (back button / tapping outside), so this renders nothing there.
 */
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

/** Numeric keyboardType values TextField auto-wires the accessory for. */
export const NUMERIC_KEYBOARD_TYPES = new Set(["decimal-pad", "numeric", "number-pad"]);
