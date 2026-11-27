import { useEffect } from "react";
import type { ViewProps } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

type SkeletonProps = ViewProps & {
  width?: number | `${number}%`;
  height?: number;
};

export function Skeleton({
  width,
  height = 14,
  style,
  className,
  ...rest
}: SkeletonProps) {
  const opacity = useSharedValue(0.4);

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(1, { duration: 700, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
  }, [opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      className={["rounded-md bg-muted", className ?? ""]
        .filter(Boolean)
        .join(" ")}
      style={[{ width, height }, animatedStyle, style]}
      {...rest}
    />
  );
}
