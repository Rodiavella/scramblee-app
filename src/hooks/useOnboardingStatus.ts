import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/auth/AuthContext";
import { getActiveGoal } from "@/api/userGoals";

export type OnboardingPhase = "profile" | "measurements" | "done";

export type OnboardingStatus = {
  isLoading: boolean;
  phase: OnboardingPhase | null;
};

export const MEASUREMENTS_FLOW_DONE_STEP = "measurements-done";

/**
 * Port of fitmate-frontend's hooks/use-onboarding-status.ts, now including
 * the "measurements" phase (the post-onboarding M1-M3 body-measurements
 * mini-wizard) — once the profile+goal phase is done, the user lands
 * there until onboardingStep is marked "measurements-done".
 */
export function useOnboardingStatus(): OnboardingStatus {
  const { user } = useAuth();

  const profilePhaseDone = !!user?.profileComplete && !!user.preference?.checkInWeekday;
  const measurementsPhaseDone = user?.preference?.onboardingStep === MEASUREMENTS_FLOW_DONE_STEP;

  const goalQuery = useQuery({
    queryKey: ["active-goal"],
    queryFn: getActiveGoal,
    enabled: profilePhaseDone,
    retry: false,
  });

  if (!user) return { isLoading: true, phase: null };
  if (!profilePhaseDone) return { isLoading: false, phase: "profile" };
  if (goalQuery.isLoading) return { isLoading: true, phase: null };
  if (goalQuery.isError) {
    return { isLoading: false, phase: measurementsPhaseDone ? "done" : "measurements" };
  }
  if (!goalQuery.data) return { isLoading: false, phase: "profile" };
  return { isLoading: false, phase: measurementsPhaseDone ? "done" : "measurements" };
}
