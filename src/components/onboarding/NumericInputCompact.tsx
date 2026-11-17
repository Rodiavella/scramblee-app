import { useState } from "react";
import { TextInput, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { NUMERIC_KEYBOARD_ACCESSORY_ID } from "@/components/ui/NumericKeyboardAccessory";
import { DECIMAL_SEPARATOR, sanitizeDecimalInput, sanitizeIntegerInput } from "@/lib/decimal-input";
import { colors } from "@/theme/colors";
import { fontFamily, textStyles } from "@/theme/typography";

type NumericInputCompactProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  unit?: string;
  placeholder?: string;
  decimals?: number;
  maxIntegerDigits?: number;
  error?: string;
};

/**
 * Ported from fitmate-frontend's components/onboarding/numeric-input-
 * compact.tsx — label left, small borderless input + unit right, one row.
 * Used by the bodyFat screen's skinfold-site fields.
 */
export function NumericInputCompact({
  label,
  value,
  onChange,
  unit,
  placeholder,
  decimals = 0,
  maxIntegerDigits = 2,
  error,
}: NumericInputCompactProps) {
  const [focused, setFocused] = useState(false);

  function handleChange(raw: string) {
    const next = decimals > 0 ? sanitizeDecimalInput(raw, DECIMAL_SEPARATOR, decimals) : sanitizeIntegerInput(raw);
    if (next === null) return;
    if (next.split(DECIMAL_SEPARATOR)[0].length > maxIntegerDigits) return;
    onChange(next);
  }

  return (
    <View className="gap-1">
      <View className="flex-row items-center justify-between gap-3 py-1">
        <AppText variant="bodyMd" className="flex-1">
          {label}
        </AppText>
        <View
          className="w-24 flex-row items-center justify-center gap-1 px-2 py-1"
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
              textStyles.numberMd,
              { lineHeight: textStyles.numberMd.fontSize * 1.3, color: colors.foreground, textAlign: "center", minWidth: 32 },
            ]}
          />
          {unit && (
            <AppText variant="label" color="mutedForeground" style={{ fontFamily: fontFamily.bold }}>
              {unit}
            </AppText>
          )}
        </View>
      </View>
      {error && (
        <AppText variant="caption" color="destructive" style={{ textAlign: "right" }}>
          {error}
        </AppText>
      )}
    </View>
  );
}
