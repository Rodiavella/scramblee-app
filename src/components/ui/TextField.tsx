import { Text, TextInput, View } from "react-native";
import type { TextInputProps } from "react-native";
import { colors } from "@/theme/colors";
import { textStyles } from "@/theme/typography";

export type TextFieldProps = TextInputProps & {
  label?: string;
  error?: string;
};

export function TextField({ label, error, style, ...rest }: TextFieldProps) {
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
          error ? "border-destructive" : "border-input",
        ].join(" ")}
        placeholderTextColor={colors.mutedForeground}
        style={[textStyles.bodyMd, { color: colors.foreground }, style]}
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
