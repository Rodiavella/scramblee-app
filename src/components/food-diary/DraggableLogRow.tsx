import * as Haptics from "expo-haptics";
import { useContext } from "react";
import { Platform, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { AppText } from "@/components/ui/AppText";
import { DragAutoScrollContext } from "@/components/food-diary/DragAutoScrollContext";
import { formatNumber } from "@/lib/format-number";
import { colors } from "@/theme/colors";
import type { FoodLog } from "@/types/foodLog";

const HOLD_BEFORE_DRAG_MS = 500;
const MOVE_DEADZONE_PX = 6;

type DraggableLogRowProps = {
  log: FoodLog;
  onEdit: () => void;
  onLongPressMenu: () => void;
  onDragStart: () => void;
  onDragOver: (absoluteY: number) => void;
  onDrop: () => void;
  onDragEnd: () => void;
};

function triggerHoldHaptic() {
  if (Platform.OS === "web") return;
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
}

export function DraggableLogRow({
  log,
  onEdit,
  onLongPressMenu,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: DraggableLogRowProps) {
  const autoScroll = useContext(DragAutoScrollContext);
  const translateY = useSharedValue(0);
  const dragging = useSharedValue(false);
  const startAbsoluteY = useSharedValue(0);

  const tap = Gesture.Tap().onEnd(() => {
    runOnJS(onEdit)();
  });

  const pan = Gesture.Pan()
    .activateAfterLongPress(HOLD_BEFORE_DRAG_MS)
    .onStart((event) => {
      dragging.value = true;
      startAbsoluteY.value = event.absoluteY;
      if (autoScroll) {
        const offset = autoScroll.scrollOffset.get();
        autoScroll.dragScrollStart.set(offset);
        autoScroll.dragScroll.set(offset);
        autoScroll.fingerY.set(event.absoluteY);
      }
      runOnJS(triggerHoldHaptic)();
      runOnJS(onLongPressMenu)();
      runOnJS(onDragStart)();
    })
    .onUpdate((event) => {
      translateY.value = event.translationY;
      const scrolled = autoScroll ? autoScroll.dragScroll.get() - autoScroll.dragScrollStart.get() : 0;
      if (autoScroll) autoScroll.fingerY.set(event.absoluteY);
      if (Math.abs(event.absoluteY - startAbsoluteY.value) > MOVE_DEADZONE_PX) {
        if (autoScroll) autoScroll.dragActive.set(true);
        runOnJS(onDragOver)(event.absoluteY + scrolled);
      }
    })
    .onEnd(() => {
      runOnJS(onDrop)();
    })
    .onFinalize(() => {
      translateY.value = 0;
      dragging.value = false;
      if (autoScroll) autoScroll.dragActive.set(false);
      runOnJS(onDragEnd)();
    });

  const composed = Gesture.Simultaneous(pan, tap);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY:
          translateY.value +
          (dragging.value && autoScroll
            ? autoScroll.dragScroll.get() - autoScroll.dragScrollStart.get()
            : 0),
      },
    ],
    zIndex: dragging.value ? 10 : 0,
    backgroundColor: dragging.value ? colors.card : "transparent",
    borderRadius: dragging.value ? 8 : 0,
    paddingHorizontal: dragging.value ? 8 : 0,
    paddingVertical: dragging.value ? 4 : 0,
    marginHorizontal: dragging.value ? -8 : 0,
    shadowColor: "#000",
    shadowOpacity: dragging.value ? 0.3 : 0,
    shadowRadius: dragging.value ? 6 : 0,
    shadowOffset: { width: 0, height: dragging.value ? 3 : 0 },
    elevation: dragging.value ? 6 : 0,
  }));

  return (
    <GestureDetector gesture={composed}>
      <Animated.View style={animatedStyle}>
        <View className="flex-row items-center justify-between gap-2">
          <AppText variant="bodyMd" numberOfLines={1} className="min-w-0 flex-1">
            {log.food.name}
          </AppText>
          <AppText variant="bodySm" color="mutedForeground" className="shrink-0">
            {formatNumber(log.calories)} kcal
          </AppText>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}
