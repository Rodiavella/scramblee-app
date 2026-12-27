import { createContext } from "react";
import type { SharedValue } from "react-native-reanimated";

export type DragAutoScroll = {
  scrollOffset: SharedValue<number>;
  dragScroll: SharedValue<number>;
  dragScrollStart: SharedValue<number>;
  fingerY: SharedValue<number>;
  dragActive: SharedValue<boolean>;
};

export const DragAutoScrollContext = createContext<DragAutoScroll | null>(null);
