import * as Haptics from "expo-haptics";
import type { BottomTabBarProps } from "expo-router/tabs";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import type { LayoutChangeEvent } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { colors } from "@/theme/colors";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const BAR_HEIGHT = 64;
const BAR_PADDING = 6;
const SIDE_MARGIN = 16;
const BOTTOM_GAP = 8;
const ICON_SIZE = 20;
const SPRING = { damping: 20, stiffness: 220, mass: 0.8 } as const;

function bottomPadding(safeAreaBottom: number) {
  return Math.max(safeAreaBottom, BOTTOM_GAP * 2) + BOTTOM_GAP;
}

export function useFloatingTabBarHeight() {
  const insets = useSafeAreaInsets();
  return BAR_HEIGHT + bottomPadding(insets.bottom);
}

export function FloatingTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const [innerWidth, setInnerWidth] = useState(0);
  const itemWidth = state.routes.length > 0 ? innerWidth / state.routes.length : 0;
  const translateX = useSharedValue(0);
  const hasMeasured = innerWidth > 0;

  useEffect(() => {
    if (!hasMeasured) return;
    translateX.set(withSpring(state.index * itemWidth, SPRING));
  }, [state.index, itemWidth, hasMeasured, translateX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.get() }],
  }));

  function handleLayout(event: LayoutChangeEvent) {
    const width = event.nativeEvent.layout.width - BAR_PADDING * 2;
    if (width === innerWidth) return;
    translateX.set(state.index * (width / state.routes.length));
    setInnerWidth(width);
  }

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        left: SIDE_MARGIN,
        right: SIDE_MARGIN,
        bottom: bottomPadding(insets.bottom),
      }}
    >
      <View
        role="tablist"
        onLayout={handleLayout}
        className="flex-row rounded-full bg-muted"
        style={{ height: BAR_HEIGHT, padding: BAR_PADDING }}
      >
        {hasMeasured ? (
          <Animated.View
            pointerEvents="none"
            className="absolute rounded-full bg-card"
            style={[
              { top: BAR_PADDING, bottom: BAR_PADDING, left: BAR_PADDING, width: itemWidth },
              indicatorStyle,
            ]}
          />
        ) : null}
        {state.routes.map((route, index) => {
          const focused = index === state.index;
          const { options } = descriptors[route.key];

          function onPress() {
            const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              void Haptics.selectionAsync();
              navigateToTab(route.key);
            }
          }

          function onLongPress() {
            emitter.emit({ type: "tabLongPress", target: route.key });
          }

          return (
            <Pressable
              key={route.key}
              role="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              onPress={onPress}
              onLongPress={onLongPress}
              className="flex-1 items-center justify-center"
            >
              {options.tabBarIcon?.({
                focused,
                color: focused ? colors.foreground : colors.mutedForeground,
                size: ICON_SIZE,
              })}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
