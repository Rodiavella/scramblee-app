import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";

type MeasurementStepShellProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer: ReactNode;
};

export function MeasurementStepShell({ title, subtitle, children, footer }: MeasurementStepShellProps) {
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-8 px-5 pb-4"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <View style={{ height: insets.top + 16 }} />
        <View className="gap-2">
          <AppText variant="headingXl">{title}</AppText>
          {subtitle && (
            <AppText variant="bodyMd" color="mutedForeground">
              {subtitle}
            </AppText>
          )}
        </View>
        <View className="flex-1 gap-8">{children}</View>
      </ScrollView>

      <View style={{ paddingBottom: insets.bottom + 24 }} className="gap-3 bg-background px-5 pt-2">
        {footer}
      </View>
    </KeyboardAvoidingView>
  );
}
