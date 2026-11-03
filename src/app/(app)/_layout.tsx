import { useEffect } from "react";
import { Stack, usePathname, router } from "expo-router";
import { useOnboardingStatus } from "@/hooks/useOnboardingStatus";

/**
 * Mirrors the web's RequireGoal (components/auth/require-goal.tsx) —
 * redirects to /onboarding whenever the profile/goal phase isn't done
 * yet, guarded against a redirect loop while already on that route.
 */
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

  return <Stack screenOptions={{ headerShown: false }} />;
}
