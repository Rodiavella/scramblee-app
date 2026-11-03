import type { ReactNode } from "react";
import { ChevronLeft, X } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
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

/** Ported from fitmate-frontend's components/check-in/check-in-step.tsx —
 * leading X/Back icon + a row of step-progress segments + title/subtitle +
 * scrollable content + a sticky footer (the web passes arbitrary footer
 * content too, e.g. an inline error above the button, or two buttons). */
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
    <View className="flex-1 bg-background">
      <ScrollView className="flex-1" contentContainerClassName="gap-6 px-5 pb-4">
        <View style={{ height: insets.top + 16 }} />

        <View className="gap-3">
          <View className="flex-row items-center justify-between">
            <Pressable onPress={onLeadingAction} className="size-8 items-center justify-center">
              <LeadingIcon size={20} color={colors.foreground} />
            </Pressable>
            <AppText variant="label">{headerLabel}</AppText>
            <View className="size-8" />
          </View>
          <View className="flex-row gap-1">
            {Array.from({ length: totalSteps }, (_, index) => (
              <View
                key={index}
                className="h-1 flex-1 rounded-full"
                style={{ backgroundColor: index <= stepIndex ? colors.foreground : colors.muted }}
              />
            ))}
          </View>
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
    </View>
  );
}
