import { router } from "expo-router";
import { View } from "react-native";
import { AuthScreenLayout } from "@/components/auth/AuthScreenLayout";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { useLocale } from "@/i18n";

export default function WelcomeScreen() {
  const { t } = useLocale();

  return (
    <AuthScreenLayout
      footer={
        <>
          <Button
            label={t("welcome.createAccountAction")}
            onPress={() => router.push("/register")}
            className="min-h-12"
          />
          <Button
            label={t("welcome.loginAction")}
            variant="secondary"
            onPress={() => router.push("/login")}
            className="min-h-12"
          />
        </>
      }
    >
      <View className="items-center">
        <AppText variant="headingXl">{t("login.title")}</AppText>
      </View>
    </AuthScreenLayout>
  );
}
