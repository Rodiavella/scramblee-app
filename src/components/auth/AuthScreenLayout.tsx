import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type AuthScreenLayoutProps = {
  header?: ReactNode;
  children: ReactNode;
  footer: ReactNode;
};

/**
 * Shared "content near the top, primary action pinned near the bottom"
 * shell for the auth screens (login + the 3 register steps), matching
 * the prototype's rhythm — header/fields at the top, a lot of breathing
 * room, then the button + footer link close to the bottom edge — instead
 * of the vertically-centered layout these screens used before. Modeled
 * after components/check-in/CheckInStepShell.tsx's scroll-content +
 * sticky-footer split.
 */
export function AuthScreenLayout({ header, children, footer }: AuthScreenLayoutProps) {
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-8 px-6"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <View style={{ height: insets.top + 24 }} />
        {header}
        <View className="gap-6">{children}</View>
      </ScrollView>

      <View style={{ paddingBottom: insets.bottom + 24 }} className="gap-3 bg-background px-6 pt-2">
        {footer}
      </View>
    </KeyboardAvoidingView>
  );
}
