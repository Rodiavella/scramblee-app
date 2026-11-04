import "@/global.css";

import { useEffect } from "react";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "@/auth/AuthContext";
import { NumericKeyboardAccessory } from "@/components/ui/NumericKeyboardAccessory";
import { LocaleProvider } from "@/i18n";
import { useAppFonts } from "@/theme/useAppFonts";

void SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootNavigator() {
  const { status } = useAuth();

  useEffect(() => {
    if (status !== "bootstrapping") {
      void SplashScreen.hideAsync();
    }
  }, [status]);

  if (status === "bootstrapping") {
    return null;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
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
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
        <NumericKeyboardAccessory />
      </LocaleProvider>
    </QueryClientProvider>
  );
}
