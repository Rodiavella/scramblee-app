import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Dumbbell, House, NotebookPen } from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";
import { Text } from "react-native";
import { useLocale } from "@/i18n";
import { colors } from "@/theme/colors";
import { textStyles } from "@/theme/typography";

const ICON_SIZE = 22;

function tabIcon(Icon: LucideIcon) {
  function TabIcon({ focused }: { focused: boolean }) {
    return (
      <Icon
        size={ICON_SIZE}
        color={focused ? colors.primary : colors.mutedForeground}
      />
    );
  }
  return TabIcon;
}

function tabLabel(label: string) {
  function TabLabel({ focused }: { focused: boolean }) {
    return (
      <Text
        style={[
          textStyles.caption,
          {
            color: focused ? colors.foreground : colors.mutedForeground,
            fontFamily: focused
              ? textStyles.button.fontFamily
              : textStyles.caption.fontFamily,
          },
        ]}
      >
        {label}
      </Text>
    );
  }
  return TabLabel;
}

export default function TabsLayout() {
  const { t } = useLocale();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          height: 60 + insets.bottom,
          paddingBottom: insets.bottom,
          paddingTop: 8,
          backgroundColor: colors.background,
          borderTopWidth: 1,
          borderTopColor: colors.card,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: tabIcon(House),
          tabBarLabel: tabLabel(t("tabs.today")),
        }}
      />
      <Tabs.Screen
        name="diario"
        options={{
          tabBarIcon: tabIcon(NotebookPen),
          tabBarLabel: tabLabel(t("tabs.diary")),
        }}
      />
      <Tabs.Screen
        name="exercicios"
        options={{
          tabBarIcon: tabIcon(Dumbbell),
          tabBarLabel: tabLabel(t("tabs.exercises")),
        }}
      />
    </Tabs>
  );
}
