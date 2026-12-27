import type { ReactNode, Ref } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type AuthScreenLayoutProps = {
  header?: ReactNode;
  children: ReactNode;
  footer: ReactNode;
  scrollRef?: Ref<React.ComponentRef<typeof ScrollView>>;
  automaticallyAdjustKeyboardInsets?: boolean;
};

export function AuthScreenLayout({
  header,
  children,
  footer,
  scrollRef,
  automaticallyAdjustKeyboardInsets = true,
}: AuthScreenLayoutProps) {
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        ref={scrollRef}
        className="flex-1"
        contentContainerClassName="gap-8 px-6"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets={automaticallyAdjustKeyboardInsets}
      >
        <View style={{ height: insets.top + 16 }} />
        {header}
        <View className="gap-6">{children}</View>
      </ScrollView>

      <View style={{ paddingBottom: insets.bottom + 24 }} className="gap-3 bg-background px-6 pt-2">
        {footer}
      </View>
    </KeyboardAvoidingView>
  );
}
