import { ActivityIndicator, Pressable, Text } from "react-native";
import type { PressableProps } from "react-native";
import { colors } from "@/theme/colors";
import { textStyles } from "@/theme/typography";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";
export type ButtonSize = "default" | "sm";

type ButtonProps = {
  label: string;
  onPress?: PressableProps["onPress"];
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
};

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-primary active:opacity-80",
  secondary: "bg-transparent border border-foreground active:bg-accent",
  ghost: "bg-transparent active:bg-accent",
  destructive:
    "bg-transparent border border-destructive active:bg-destructive/10",
};

const VARIANT_TEXT_COLOR: Record<ButtonVariant, string> = {
  primary: colors.primaryForeground,
  secondary: colors.foreground,
  ghost: colors.foreground,
  destructive: colors.destructive,
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  default: "py-2 px-6",
  sm: "py-1 px-4",
};

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "default",
  icon,
  disabled = false,
  loading = false,
  className,
}: ButtonProps) {
  const textColor = VARIANT_TEXT_COLOR[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading }}
      onPress={onPress}
      disabled={disabled || loading}
      className={[
        "flex-row items-center justify-center gap-2 rounded-full",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        disabled || loading ? "opacity-50" : "",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <>
          {icon}
          <Text style={[textStyles.button, { color: textColor }]}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}
