import { Text, View } from "react-native";
import { useAuth } from "@/auth/AuthContext";
import { Button } from "@/components/ui/Button";
import { useLocale } from "@/i18n";
import { colors } from "@/theme/colors";
import { textStyles } from "@/theme/typography";

export default function TodayScreen() {
  const { user, logout } = useAuth();
  const { t } = useLocale();

  return (
    <View className="flex-1 justify-center gap-4 bg-background px-6">
      <Text style={[textStyles.headingLg, { color: colors.foreground }]}>
        {t("tabs.today")}
      </Text>
      {user && (
        <Text style={[textStyles.bodyMd, { color: colors.mutedForeground }]}>
          {t("home.loggedInAs", { email: user.email })}
        </Text>
      )}
      <Text style={[textStyles.bodySm, { color: colors.mutedForeground }]}>
        {t("home.placeholderNote")}
      </Text>
      <Button
        label={t("common.logout")}
        variant="secondary"
        onPress={() => void logout()}
      />
    </View>
  );
}
