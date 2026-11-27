import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { AppText } from "@/components/ui/AppText";
import { formatNumber } from "@/lib/format-number";
import type { FoodLog } from "@/types/foodLog";

type DraggableLogRowProps = {
  log: FoodLog;
  onEdit: () => void;
  onLongPressMenu: () => void;
  onDragStart: () => void;
  onDrop: (absoluteY: number) => void;
};

export function DraggableLogRow({
  log,
  onEdit,
  onLongPressMenu,
  onDragStart,
  onDrop,
}: DraggableLogRowProps) {
  const translateY = useSharedValue(0);
  const dragging = useSharedValue(false);

  const tap = Gesture.Tap().onEnd(() => {
    runOnJS(onEdit)();
  });

  const longPress = Gesture.LongPress()
    .minDuration(450)
    .onStart(() => {
      runOnJS(onLongPressMenu)();
    });

  const pan = Gesture.Pan()
    .minDistance(10)
    .onStart(() => {
      dragging.value = true;
      runOnJS(onDragStart)();
    })
    .onUpdate((event) => {
      translateY.value = event.translationY;
    })
    .onEnd((event) => {
      runOnJS(onDrop)(event.absoluteY);
    })
    .onFinalize(() => {
      translateY.value = withTiming(0, { duration: 150 });
      dragging.value = false;
    });

  const composed = Gesture.Race(pan, Gesture.Exclusive(longPress, tap));

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    zIndex: dragging.value ? 10 : 0,
    opacity: dragging.value ? 0.85 : 1,
  }));

  return (
    <GestureDetector gesture={composed}>
      <Animated.View
        style={animatedStyle}
        className="flex-row items-center justify-between gap-2"
      >
        <AppText variant="bodyMd" numberOfLines={1} className="min-w-0 flex-1">
          {log.food.name}
        </AppText>
        <AppText variant="bodySm" color="mutedForeground" className="shrink-0">
          {formatNumber(log.calories)} kcal
        </AppText>
      </Animated.View>
    </GestureDetector>
  );
}
