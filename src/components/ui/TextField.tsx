import { Platform, Text, TextInput, View } from "react-native";
import type { TextInputProps } from "react-native";
import { NUMERIC_KEYBOARD_ACCESSORY_ID, NUMERIC_KEYBOARD_TYPES } from "@/components/ui/NumericKeyboardAccessory";
import { colors } from "@/theme/colors";
import { textStyles } from "@/theme/typography";

export type TextFieldProps = TextInputProps & {
  label?: string;
  error?: string;
  /** Marks the border red without rendering an error line below — for
   * callers that only need the aria-invalid-style visual cue (matching
   * the web's `aria-invalid` on a field with no inline message). */
  invalid?: boolean;
};

export function TextField({ label, error, invalid, style, keyboardType, inputAccessoryViewID, ...rest }: TextFieldProps) {
  const resolvedAccessoryViewID =
    inputAccessoryViewID ??
    (Platform.OS === "ios" && keyboardType && NUMERIC_KEYBOARD_TYPES.has(keyboardType)
      ? NUMERIC_KEYBOARD_ACCESSORY_ID
      : undefined);

  return (
    <View className="gap-1.5">
      {label && (
        <Text style={[textStyles.label, { color: colors.mutedForeground }]}>
          {label}
        </Text>
      )}
      <TextInput
        className={[
          "rounded-md border px-3 py-2.5",
          error || invalid ? "border-destructive" : "border-input",
        ].join(" ")}
        placeholderTextColor={colors.mutedForeground}
        style={[textStyles.bodyMd, { color: colors.foreground }, style]}
        keyboardType={keyboardType}
        inputAccessoryViewID={resolvedAccessoryViewID}
        {...rest}
      />
      {error && (
        <Text style={[textStyles.caption, { color: colors.destructive }]}>
          {error}
        </Text>
      )}
    </View>
  );
}
