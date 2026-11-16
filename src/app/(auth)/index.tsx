import { router } from "expo-router";
import { View } from "react-native";
import { AuthScreenLayout } from "@/components/auth/AuthScreenLayout";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { useLocale } from "@/i18n";

/**
 * The app's actual landing screen when signed out ("/", resolved
 * against the (auth) group — see the previous version of this file
 * for why a screen needs to exist here at all, not just login.tsx/
 * register.tsx). Used to redirect straight to /login; now shows just
 * the brand name and lets the person pick a direction first.
 */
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
