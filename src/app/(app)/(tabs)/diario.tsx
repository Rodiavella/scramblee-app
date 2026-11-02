import { Text, View } from "react-native";
import { useLocale } from "@/i18n";
import { colors } from "@/theme/colors";
import { textStyles } from "@/theme/typography";

export default function DiaryScreen() {
  const { t } = useLocale();
  return (
    <View className="flex-1 items-center justify-center gap-2 bg-background px-6">
      <Text style={[textStyles.headingLg, { color: colors.foreground }]}>
        {t("diary.title")}
      </Text>
      <Text
        style={[
          textStyles.bodyMd,
          { color: colors.mutedForeground, textAlign: "center" },
        ]}
      >
        {t("diary.comingSoon")}
      </Text>
    </View>
  );
}
