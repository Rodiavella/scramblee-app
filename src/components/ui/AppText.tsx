import { Text } from "react-native";
import type { TextProps } from "react-native";
import { colors, type ColorToken } from "@/theme/colors";
import { textStyles, type TextStyleToken } from "@/theme/typography";

export type AppTextProps = TextProps & {
  variant?: TextStyleToken;
  color?: ColorToken;
};

/**
 * Thin wrapper so dashboard cards can write
 * `<AppText variant="caption" color="mutedForeground">` instead of
 * repeating `style={[textStyles.caption, {color: colors.mutedForeground}]}`
 * at every call site.
 */
export function AppText({
  variant = "bodyMd",
  color = "foreground",
  style,
  ...rest
}: AppTextProps) {
  return (
    <Text style={[textStyles[variant], { color: colors[color] }, style]} {...rest} />
  );
}
