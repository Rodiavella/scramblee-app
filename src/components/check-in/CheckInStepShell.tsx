import type { ReactNode } from "react";
import { ChevronLeft, X } from "lucide-react-native";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { colors } from "@/theme/colors";

type CheckInStepShellProps = {
  headerLabel: string;
  stepIndex: number;
  totalSteps: number;
  leading: "close" | "back";
  onLeadingAction: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer: ReactNode;
};

export function CheckInStepShell({
  headerLabel,
  stepIndex,
  totalSteps,
  leading,
  onLeadingAction,
  title,
  subtitle,
  children,
  footer,
}: CheckInStepShellProps) {
  const insets = useSafeAreaInsets();
  const LeadingIcon = leading === "close" ? X : ChevronLeft;

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-6 px-5 pb-4"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <View style={{ height: insets.top + 16 }} />

        <View className="gap-3">
          <View className="flex-row items-center justify-between">
            <Pressable onPress={onLeadingAction} className="size-8 items-center justify-center">
              <LeadingIcon size={20} color={colors.foreground} />
            </Pressable>
            <AppText variant="label">{headerLabel}</AppText>
            <View className="size-8" />
          </View>
          <ProgressBar value={stepIndex + 1} goal={totalSteps} indicatorClassName="bg-primary" />
        </View>

        <View className="gap-2">
          <AppText variant="headingXl">{title}</AppText>
          {subtitle && (
            <AppText variant="bodyMd" color="mutedForeground">
              {subtitle}
            </AppText>
          )}
        </View>

        <View className="flex-1 gap-6">{children}</View>
      </ScrollView>

      <View style={{ paddingBottom: insets.bottom + 24 }} className="gap-3 bg-background px-5 pt-2">
        {footer}
      </View>
    </KeyboardAvoidingView>
  );
}
