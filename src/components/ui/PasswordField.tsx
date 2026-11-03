import { forwardRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Eye, EyeOff } from "lucide-react-native";
import { colors } from "@/theme/colors";
import { textStyles } from "@/theme/typography";
import type { TextFieldProps } from "./TextField";

export const PasswordField = forwardRef<
  React.ComponentRef<typeof TextInput>,
  TextFieldProps
>(function PasswordField({ label, error, style, ...rest }, ref) {
  const [visible, setVisible] = useState(false);

  return (
    <View className="gap-1.5">
      {label && (
        <Text style={[textStyles.label, { color: colors.mutedForeground }]}>
          {label}
        </Text>
      )}
      <View
        className={[
          "flex-row items-center rounded-md border px-3",
          error ? "border-destructive" : "border-input",
        ].join(" ")}
      >
        <TextInput
          ref={ref}
          className="flex-1 py-2.5"
          secureTextEntry={!visible}
          placeholderTextColor={colors.mutedForeground}
          style={[textStyles.bodyMd, { color: colors.foreground }, style]}
          {...rest}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? "Hide password" : "Show password"}
          onPress={() => setVisible((prev) => !prev)}
          className="p-1"
        >
          {visible ? (
            <EyeOff size={18} color={colors.mutedForeground} />
          ) : (
            <Eye size={18} color={colors.mutedForeground} />
          )}
        </Pressable>
      </View>
      {error && (
        <Text style={[textStyles.caption, { color: colors.destructive }]}>
          {error}
        </Text>
      )}
    </View>
  );
});
