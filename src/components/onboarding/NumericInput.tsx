import { useState } from "react";
import { TextInput, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { NUMERIC_KEYBOARD_ACCESSORY_ID } from "@/components/ui/NumericKeyboardAccessory";
import { DECIMAL_SEPARATOR, sanitizeDecimalInput, sanitizeIntegerInput } from "@/lib/decimal-input";
import { colors } from "@/theme/colors";
import { fontFamily, textStyles } from "@/theme/typography";

type NumericInputProps = {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  unit?: string;
  placeholder?: string;
  decimals?: number;
  maxIntegerDigits?: number;
  error?: string;
};

/**
 * Ported from fitmate-frontend's components/onboarding/numeric-input.tsx
 * — a borderless, centered big-number field (label above, unit beside the
 * value) instead of the boxed TextField, for onboarding's height/weight/
 * pace/target fields. RN has no `:focus-within`, so the ring is simulated
 * with onFocus/onBlur state on the wrapping View.
 */
export function NumericInput({
  label,
  value,
  onChange,
  unit,
  placeholder,
  decimals = 0,
  maxIntegerDigits = 3,
  error,
}: NumericInputProps) {
  const [focused, setFocused] = useState(false);

  function handleChange(raw: string) {
    const next = decimals > 0 ? sanitizeDecimalInput(raw, DECIMAL_SEPARATOR, decimals) : sanitizeIntegerInput(raw);
    if (next === null) return;
    if (next.split(DECIMAL_SEPARATOR)[0].length > maxIntegerDigits) return;
    onChange(next);
  }

  return (
    <View className="items-center gap-1">
      {label && (
        <AppText variant="label" color="mutedForeground">
          {label}
        </AppText>
      )}
      <View
        className="w-full flex-row items-center justify-center gap-1 px-2 py-1"
        style={{
          borderRadius: 8,
          borderWidth: focused ? 2 : 0,
          borderColor: focused ? (error ? colors.destructive : colors.ring) : "transparent",
        }}
      >
        <TextInput
          value={value}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          keyboardType={decimals > 0 ? "decimal-pad" : "number-pad"}
          inputAccessoryViewID={NUMERIC_KEYBOARD_ACCESSORY_ID}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChangeText={handleChange}
          style={[
            textStyles.numberLg,
            { lineHeight: textStyles.numberLg.fontSize * 1.3, color: colors.foreground, textAlign: "center", minWidth: 60 },
          ]}
        />
        {unit && (
          <AppText variant="label" color="mutedForeground" style={{ fontFamily: fontFamily.bold }}>
            {unit}
          </AppText>
        )}
      </View>
      {error && (
        <AppText variant="caption" color="destructive" style={{ textAlign: "center" }}>
          {error}
        </AppText>
      )}
    </View>
  );
}
