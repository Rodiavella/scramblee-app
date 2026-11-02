import { View } from "react-native";
import { Card } from "@/components/ui/Card";
import { AppText } from "@/components/ui/AppText";
import { MacroRing, type Macro } from "./MacroRing";
import { useLocale } from "@/i18n";

type MacrosRingCardProps = {
  totals: { protein: number; carbs: number; fat: number };
  goals: { protein: number; carbs: number; fat: number } | null;
};

export function MacrosRingCard({ totals, goals }: MacrosRingCardProps) {
  const { t } = useLocale();

  const items: { macro: Macro; label: string }[] = [
    { macro: "protein", label: t("dashboard.macros.protein") },
    { macro: "carbs", label: t("dashboard.macros.carbs") },
    { macro: "fat", label: t("dashboard.macros.fat") },
  ];

  return (
    <Card className="gap-4">
      <AppText variant="caption" color="mutedForeground">
        {t("dashboard.macrosCard.title")}
      </AppText>
      <View className="flex-row justify-between">
        {items.map(({ macro, label }) => (
          <MacroRing
            key={macro}
            macro={macro}
            label={label}
            consumed={totals[macro]}
            goal={goals?.[macro]}
          />
        ))}
      </View>
    </Card>
  );
}
