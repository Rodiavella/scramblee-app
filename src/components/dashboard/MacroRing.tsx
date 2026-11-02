import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { AppText } from "@/components/ui/AppText";
import { colors, type ColorToken } from "@/theme/colors";
import { formatNumber } from "@/lib/format-number";

export type Macro = "protein" | "carbs" | "fat";

const SIZE = 90;
const STROKE = 2.25;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const START_ROTATION = 90;

const MACRO_COLOR_TOKEN: Record<Macro, ColorToken> = {
  protein: "macroProtein",
  carbs: "macroCarbs",
  fat: "macroFat",
};

type MacroRingProps = {
  macro: Macro;
  label: string;
  consumed: number;
  goal: number | null | undefined;
};

export function MacroRing({ macro, label, consumed, goal }: MacroRingProps) {
  const rawProgress = goal ? Math.min(consumed / goal, 1) : 0;
  const arcLength = CIRCUMFERENCE * rawProgress;
  const colorToken = MACRO_COLOR_TOKEN[macro];

  return (
    <View className="items-center gap-2">
      <View style={{ width: SIZE, height: SIZE }}>
        <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={colors.muted}
            strokeWidth={STROKE}
          />
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={colors[colorToken]}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${CIRCUMFERENCE}`}
            transform={`rotate(${START_ROTATION} ${SIZE / 2} ${SIZE / 2})`}
          />
        </Svg>
        <View className="absolute inset-0 items-center justify-center">
          <AppText variant="numberMd" color={colorToken}>
            {formatNumber(consumed)}g
          </AppText>
          {goal != null && (
            <AppText variant="caption" color="mutedForeground">
              /{formatNumber(goal)}g
            </AppText>
          )}
        </View>
      </View>
      <AppText variant="label">{label}</AppText>
    </View>
  );
}
