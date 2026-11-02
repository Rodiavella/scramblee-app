import type { TextStyle } from "react-native";

/**
 * Keys passed to useFonts() in the root layout must match these exactly —
 * the key you register a font under becomes its fontFamily string.
 */
export const fontFamily = {
  regular: "Nunito_400Regular",
  medium: "Nunito_500Medium",
  semibold: "Nunito_600SemiBold",
  bold: "Nunito_700Bold",
} as const;

const tabularNums: Pick<TextStyle, "fontVariant"> = {
  fontVariant: ["tabular-nums"],
};

/**
 * Mirrors design-system.md §3. Each key bundles size/line-height/
 * letter-spacing/weight as a single style object — Tailwind's fontSize
 * tuple doesn't carry font-weight, so composing this via className would
 * take 2-3 utilities per usage; a plain style object keeps call sites to
 * one prop (style={textStyles.numberXl}) instead.
 */
export const textStyles = {
  numberDisplay: {
    fontFamily: fontFamily.bold,
    fontSize: 56,
    lineHeight: 60,
    letterSpacing: -0.02 * 56,
    ...tabularNums,
  },
  numberXl: {
    fontFamily: fontFamily.bold,
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -0.02 * 40,
    ...tabularNums,
  },
  numberLg: {
    fontFamily: fontFamily.bold,
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: -0.02 * 28,
    ...tabularNums,
  },
  numberMd: {
    fontFamily: fontFamily.semibold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.02 * 18,
    ...tabularNums,
  },
  headingXl: {
    fontFamily: fontFamily.semibold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.01 * 28,
  },
  headingLg: {
    fontFamily: fontFamily.semibold,
    fontSize: 22,
    lineHeight: 28,
  },
  headingMd: {
    fontFamily: fontFamily.semibold,
    fontSize: 18,
    lineHeight: 24,
  },
  bodyMd: {
    fontFamily: fontFamily.regular,
    fontSize: 16,
    lineHeight: 24,
  },
  bodySm: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  label: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
  },
  caption: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    lineHeight: 16,
  },
  button: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    lineHeight: 24,
  },
} satisfies Record<string, TextStyle>;

export type TextStyleToken = keyof typeof textStyles;
