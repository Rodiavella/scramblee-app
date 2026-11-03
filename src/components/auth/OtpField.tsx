import { type ComponentRef, useRef } from "react";
import { Pressable, TextInput, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { colors } from "@/theme/colors";
import { textStyles } from "@/theme/typography";

type OtpFieldProps = {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  invalid?: boolean;
  onComplete?: (value: string) => void;
};

/**
 * Mobile stand-in for the web's OtpInput (components/ui/otp-input.tsx) —
 * that one manages 6 separate <input> boxes with per-digit focus/paste
 * handling, which doesn't map cleanly to RN. Here a single hidden
 * TextInput (textContentType="oneTimeCode" surfaces iOS's "paste code
 * from Messages" suggestion automatically) drives 6 visual boxes
 * rendered from the string value; tapping any box focuses the real input.
 */
export function OtpField({ value, onChange, length = 6, invalid, onComplete }: OtpFieldProps) {
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  return (
    <Pressable onPress={() => inputRef.current?.focus()} className="flex-row justify-center gap-2">
      {Array.from({ length }, (_, index) => {
        const digit = value[index] ?? "";
        const isCursor = index === value.length;
        return (
          <View
            key={index}
            className="h-14 w-10 items-center justify-center rounded-lg"
            style={{
              borderWidth: 1,
              borderColor: invalid ? colors.destructive : isCursor ? colors.primary : colors.input,
            }}
          >
            <AppText variant="headingLg">{digit}</AppText>
          </View>
        );
      })}
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={(text) => {
          const digits = text.replace(/\D/g, "").slice(0, length);
          onChange(digits);
          if (digits.length === length) onComplete?.(digits);
        }}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoFocus
        maxLength={length}
        style={[textStyles.bodyMd, { position: "absolute", opacity: 0, width: 1, height: 1 }]}
      />
    </Pressable>
  );
}
