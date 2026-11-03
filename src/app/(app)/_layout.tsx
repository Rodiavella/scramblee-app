import { useEffect } from "react";
import { Stack, usePathname, router } from "expo-router";
import { useOnboardingStatus } from "@/hooks/useOnboardingStatus";
import { StepsProvider } from "@/steps/StepsProvider";

/**
 * Mirrors the web's RequireGoal (components/auth/require-goal.tsx) —
 * redirects to /onboarding whenever the profile/goal phase isn't done
 * yet, guarded against a redirect loop while already on that route.
 *
 * StepsProvider is mounted here (once, for any authenticated user,
 * including mid-onboarding) rather than per-screen, so there's a single
 * pedometer subscription and sync routine shared by the Dashboard and
 * Activities hub instead of one each.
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

  return (
    <StepsProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </StepsProvider>
  );
}
