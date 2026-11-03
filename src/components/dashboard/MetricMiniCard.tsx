import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { Pencil, Plus } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { colors, type ColorToken } from "@/theme/colors";
import { formatNumber } from "@/lib/format-number";
import { useAnimatedProgress } from "@/hooks/useAnimatedProgress";

type MetricMiniCardProps = {
  title: string;
  value: number;
  goal: number | null;
  unit: string;
  indicatorColor: ColorToken;
  actionLabel?: string;
  onAction?: () => void;
  isEditing?: boolean;
  formatValue?: (value: number) => string;
  progressKey: string;
};

/**
 * On web, ProgressBar itself has no animation — the caller adds a CSS
 * `transition-[width]` class. RN has no equivalent "animate on style
 * change" behavior, so the animated value lives here instead, driven by
 * the same useAnimatedProgress value the web version uses to decide
 * *whether* to animate at all (not just how).
 *
 * Uses react-native-reanimated (already a dependency of the default
 * Expo template) rather than RN's built-in Animated API: reading
 * Animated.Value.interpolate() during render tripped the React
 * Compiler's ref-safety lint (react-hooks/refs) — Reanimated's shared
 * values are specifically designed to be compiler-safe instead.
 *
 * indicatorColor is a theme color token, not a className, because
 * Reanimated's Animated.View isn't registered with NativeWind's
 * css-interop (only plain host components are) — resolving the color
 * via the colors map and setting it through `style` is the mechanism
 * that's guaranteed to work, not a style preference.
 */
export function MetricMiniCard({
  title,
  value,
  goal,
  unit,
  indicatorColor,
  actionLabel,
  onAction,
  isEditing,
  formatValue = formatNumber,
  progressKey,
}: MetricMiniCardProps) {
  const ActionIcon = isEditing ? Pencil : Plus;
  const rawProgress = goal ? Math.min(value / goal, 1) : 0;
  const progress = useAnimatedProgress(progressKey, rawProgress);

  const sharedProgress = useSharedValue(progress);

  useEffect(() => {
    sharedProgress.value = withTiming(progress, {
      duration: 1200,
      easing: Easing.out(Easing.ease),
    });
  }, [progress, sharedProgress]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${sharedProgress.value * 100}%`,
  }));

  return (
    <Card className="flex-1 gap-4">
      <AppText variant="caption" color="mutedForeground">
        {title}
      </AppText>

      <View className="flex-row items-baseline gap-1.5">
        <AppText variant="numberLg">{formatValue(value)}</AppText>
        {goal != null && (
          <AppText variant="bodyMd" color="mutedForeground">
            {`/ ${formatValue(goal)} ${unit}`}
          </AppText>
        )}
      </View>

      <View className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <Animated.View
          style={[
            { height: "100%", borderRadius: 9999, backgroundColor: colors[indicatorColor] },
            barStyle,
          ]}
        />
      </View>

      {actionLabel && onAction && (
        <Button
          label={actionLabel}
          variant="secondary"
          onPress={onAction}
          icon={<ActionIcon size={16} color={colors.foreground} />}
          className="w-full"
        />
      )}
    </Card>
  );
}
