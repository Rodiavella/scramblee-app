import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChartColumn, Dumbbell, Settings, Utensils } from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";
import { View } from "react-native";
import { useLocale } from "@/i18n";
import { colors } from "@/theme/colors";

const ICON_SIZE = 20;
const ACTIVE_STROKE_WIDTH = 2;
const INACTIVE_STROKE_WIDTH = 1.5;
const ACTIVE_BAR = { width: 32, height: 2 };

/**
 * Icon-only, matching the web BottomNav ((protected)/layout.tsx) exactly:
 * same 4 icons/order (ChartColumn, Utensils, Dumbbell, Settings), no text
 * label (only an accessibility label), active tab in primary color with a
 * thicker stroke and a small bar above the icon.
 */
function tabIcon(Icon: LucideIcon) {
  function TabIcon({ focused }: { focused: boolean }) {
    return (
      <View className="items-center gap-2">
        <View
          style={{
            width: ACTIVE_BAR.width,
            height: ACTIVE_BAR.height,
            borderRadius: ACTIVE_BAR.height / 2,
            backgroundColor: focused ? colors.primary : "transparent",
          }}
        />
        <Icon
          size={ICON_SIZE}
          color={focused ? colors.primary : colors.mutedForeground}
          strokeWidth={focused ? ACTIVE_STROKE_WIDTH : INACTIVE_STROKE_WIDTH}
        />
      </View>
    );
  }
  return TabIcon;
}

export default function TabsLayout() {
  const { t } = useLocale();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          height: 56 + insets.bottom,
          paddingBottom: insets.bottom,
          paddingTop: 10,
          backgroundColor: colors.background,
          borderTopWidth: 1,
          borderTopColor: colors.card,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: tabIcon(ChartColumn),
          tabBarAccessibilityLabel: t("tabs.today"),
        }}
      />
      <Tabs.Screen
        name="diario"
        options={{
          tabBarIcon: tabIcon(Utensils),
          tabBarAccessibilityLabel: t("tabs.diary"),
        }}
      />
      <Tabs.Screen
        name="exercicios"
        options={{
          tabBarIcon: tabIcon(Dumbbell),
          tabBarAccessibilityLabel: t("tabs.exercises"),
        }}
      />
      <Tabs.Screen
        name="configuracoes"
        options={{
          tabBarIcon: tabIcon(Settings),
          tabBarAccessibilityLabel: t("tabs.settings"),
        }}
      />
    </Tabs>
  );
}
