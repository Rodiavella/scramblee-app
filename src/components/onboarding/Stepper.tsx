import { useEffect, useRef } from "react";
import { Minus, Plus } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { colors } from "@/theme/colors";

const LONG_PRESS_DELAY_MS = 400;
const LONG_PRESS_INTERVAL_MS = 120;

type StepperProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  formatValue?: (value: number) => string;
  unitLabel?: string;
  compact?: boolean;
};

/** Ported from fitmate-frontend's components/onboarding/stepper.tsx —
 * same long-press-to-repeat behavior (used in the recipe-form servings
 * stepper too, but generalized here with min/max/step/format). */
export function Stepper({
  value,
  onChange,
  min = 0,
  max = 7,
  step = 1,
  formatValue,
  unitLabel,
  compact = false,
}: StepperProps) {
  const atMin = value <= min;
  const atMax = value >= max;
  const valueRef = useRef(value);
  useEffect(() => {
    valueRef.current = value;
  }, [value]);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function clamp(next: number) {
    return Math.min(max, Math.max(min, next));
  }

  function step1(direction: 1 | -1) {
    onChange(clamp(Number((valueRef.current + direction * step).toFixed(10))));
  }

  function stopLongPress() {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }

  function startLongPress(direction: 1 | -1) {
    stopLongPress();
    timeoutRef.current = setTimeout(() => {
      intervalRef.current = setInterval(() => step1(direction), LONG_PRESS_INTERVAL_MS);
    }, LONG_PRESS_DELAY_MS);
  }

  const buttonSize = compact ? 40 : 48;

  return (
    <View className="items-center gap-2">
      <View className="flex-row items-center" style={{ gap: compact ? 24 : 32 }}>
        <Pressable
          disabled={atMin}
          onPress={() => step1(-1)}
          onPressIn={() => startLongPress(-1)}
          onPressOut={stopLongPress}
          className="items-center justify-center rounded-full"
          style={{ width: buttonSize, height: buttonSize, borderWidth: 1, borderColor: colors.foreground, opacity: atMin ? 0.4 : 1 }}
        >
          <Minus size={compact ? 16 : 20} color={colors.foreground} />
        </Pressable>
        <AppText variant={compact ? "numberLg" : "numberDisplay"} style={{ minWidth: compact ? 96 : 72, textAlign: "center" }}>
          {formatValue ? formatValue(value) : String(value)}
        </AppText>
        <Pressable
          disabled={atMax}
          onPress={() => step1(1)}
          onPressIn={() => startLongPress(1)}
          onPressOut={stopLongPress}
          className="items-center justify-center rounded-full"
          style={{ width: buttonSize, height: buttonSize, borderWidth: 1, borderColor: colors.foreground, opacity: atMax ? 0.4 : 1 }}
        >
          <Plus size={compact ? 16 : 20} color={colors.foreground} />
        </Pressable>
      </View>
      {unitLabel && (
        <AppText variant="bodyMd" color="mutedForeground">
          {unitLabel}
        </AppText>
      )}
    </View>
  );
}
