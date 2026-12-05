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

      {/*
        A single Text node (goal/unit nested inside the value) instead of two
        siblings in a row: with large values (e.g. "11.073" steps), two
        separate Texts let the second one wrap onto its own line once the
        row ran out of width, breaking the card's layout. Nesting them keeps
        it one line and lets numberOfLines+adjustsFontSizeToFit shrink the
        whole thing together instead.
      */}
      <AppText variant="numberLg" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
        {formatValue(value)}
        {goal != null && (
          <AppText variant="bodyMd" color="mutedForeground">
            {` / ${formatValue(goal)} ${unit}`}
          </AppText>
        )}
      </AppText>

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
