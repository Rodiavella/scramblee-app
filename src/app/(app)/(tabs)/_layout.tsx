import { Tabs } from "expo-router";
import { ChartColumn, Dumbbell, Settings, Utensils } from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";
import type { ColorValue } from "react-native";
import { FloatingTabBar } from "@/components/navigation/FloatingTabBar";
import { useLocale } from "@/i18n";
import { colors } from "@/theme/colors";

const ACTIVE_STROKE_WIDTH = 2;
const INACTIVE_STROKE_WIDTH = 1.5;

function tabIcon(Icon: LucideIcon) {
  function TabIcon({ focused, color, size }: { focused: boolean; color: ColorValue; size: number }) {
    return (
      <Icon size={size} color={color} strokeWidth={focused ? ACTIVE_STROKE_WIDTH : INACTIVE_STROKE_WIDTH} />
    );
  }
  return TabIcon;
}

export default function TabsLayout() {
  const { t } = useLocale();

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        animation: "fade",
        sceneStyle: { backgroundColor: colors.background },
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
