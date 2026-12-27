import { router } from "expo-router";
import { View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useLocale } from "@/i18n";

type CheckInDueCardProps = {
  overdueDays?: number | null;
};

export function CheckInDueCard({ overdueDays }: CheckInDueCardProps) {
  const { t } = useLocale();
  return (
    <Card className="py-3">
      <View className="flex-row items-center justify-between gap-3">
        <AppText variant="headingMd" className="flex-1">
          {overdueDays != null
            ? t("dashboard.checkInDueCard.titleOverdue", { count: String(overdueDays) })
            : t("dashboard.checkInDueCard.title")}
        </AppText>
        <Button
          label={t("dashboard.goalTrend.makeCheckInAction")}
          variant="primary"
          size="sm"
          className="shrink-0"
          onPress={() => router.push("/check-in")}
        />
      </View>
    </Card>
  );
}
