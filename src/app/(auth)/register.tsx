import { Link } from "expo-router";
import { Text, View } from "react-native";
import { colors } from "@/theme/colors";
import { textStyles } from "@/theme/typography";
import { useLocale } from "@/i18n";

export default function RegisterScreen() {
  const { t } = useLocale();

  return (
    <View className="flex-1 items-center justify-center gap-4 bg-background px-6">
      <Text style={[textStyles.headingXl, { color: colors.foreground }]}>
        {t("register.title")}
      </Text>
      <Text
        style={[
          textStyles.bodyMd,
          { color: colors.mutedForeground, textAlign: "center" },
        ]}
      >
        {t("register.comingSoon")}
      </Text>
      <Link href="/login">
        <Text style={[textStyles.bodyMd, { color: colors.primary }]}>
          {t("login.title")}
        </Text>
      </Link>
    </View>
  );
}
