import { useEffect } from "react";
import { Stack, usePathname, router } from "expo-router";
import { useOnboardingStatus } from "@/hooks/useOnboardingStatus";
import { StepsProvider } from "@/steps/StepsProvider";
import { colors } from "@/theme/colors";

export default function AppLayout() {
  const { phase } = useOnboardingStatus();
  const pathname = usePathname();

  useEffect(() => {
    if (phase === "profile" && pathname !== "/onboarding") {
      router.replace("/onboarding");
    } else if (phase === "measurements" && pathname !== "/onboarding/measurements") {
      router.replace("/onboarding/measurements");
    }
  }, [phase, pathname]);

  return (
    <StepsProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
    </StepsProvider>
  );
}
