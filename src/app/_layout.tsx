import "@/global.css";

import { useEffect } from "react";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "@/auth/AuthContext";
import { NumericKeyboardAccessory } from "@/components/ui/NumericKeyboardAccessory";
import { LocaleProvider, useLocale } from "@/i18n";
import { configureRestAlarm } from "@/lib/rest-alarm";
import { colors } from "@/theme/colors";
import { useAppFonts } from "@/theme/useAppFonts";

function Placeholder() {
  return <View style={{ flex: 1, backgroundColor: colors.background }} />;
}

void SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootNavigator() {
  const { status } = useAuth();
  const { t } = useLocale();

  useEffect(() => {
    configureRestAlarm(t("activities.session.restAlarmChannel"));
  }, [t]);

  useEffect(() => {
    if (status !== "bootstrapping") {
      void SplashScreen.hideAsync();
    }
  }, [status]);

  if (status === "bootstrapping") {
    return <Placeholder />;
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Protected guard={status !== "authenticated"}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={status === "authenticated"}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useAppFonts();

  if (!fontsLoaded) {
    return <Placeholder />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <LocaleProvider>
          <AuthProvider>
            <RootNavigator />
          </AuthProvider>
          <NumericKeyboardAccessory />
        </LocaleProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
