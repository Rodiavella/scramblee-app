import { useCallback, useEffect, useRef } from "react";
import type { ComponentRef } from "react";
import { Keyboard, Platform, ScrollView, TextInput } from "react-native";
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from "react-native";

export type FocusableInput = ComponentRef<typeof TextInput>;

const KEYBOARD_SETTLE_MS = 50;

export function useCenterFocusedInput() {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const viewportHeight = useRef(0);
  const scrollOffset = useRef(0);
  const focusedInput = useRef<FocusableInput | null>(null);

  const centerInput = useCallback((input: FocusableInput | null) => {
    const scroll = scrollRef.current;
    if (!input || !scroll) return;
    focusedInput.current = input;
    const keyboardHeight = Platform.OS === "ios" ? Keyboard.metrics()?.height ?? 0 : 0;
    const visibleHeight = viewportHeight.current - keyboardHeight;
    if (visibleHeight <= 0) return;
    scroll.measureInWindow((_scrollX, scrollY) => {
      input.measureInWindow((_inputX, inputY, _width, inputHeight) => {
        const inputTopInContent = scrollOffset.current + (inputY - scrollY);
        const target = inputTopInContent + inputHeight / 2 - visibleHeight / 2;
        scroll.scrollTo({ y: Math.max(0, target), animated: true });
      });
    });
  }, []);

  useEffect(() => {
    const subscription = Keyboard.addListener("keyboardDidShow", () => {
      setTimeout(() => {
        const input = focusedInput.current;
        if (input?.isFocused()) centerInput(input);
        else focusedInput.current = null;
      }, KEYBOARD_SETTLE_MS);
    });
    return () => subscription.remove();
  }, [centerInput]);

  const onLayout = useCallback((event: LayoutChangeEvent) => {
    viewportHeight.current = event.nativeEvent.layout.height;
  }, []);

  const onScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollOffset.current = event.nativeEvent.contentOffset.y;
  }, []);

  return { scrollRef, onLayout, onScroll, centerInput };
}
