import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/auth/AuthContext";
import { getActiveGoal } from "@/api/userGoals";

export type OnboardingPhase = "profile" | "done";

export type OnboardingStatus = {
  isLoading: boolean;
  phase: OnboardingPhase | null;
};

/**
 * Trimmed port of fitmate-frontend's hooks/use-onboarding-status.ts — only
 * "profile" and "done" phases. The web's "measurements" phase (the post-
 * onboarding M1-M4 body-measurements flow) isn't ported; once the profile
 * phase is done, mobile goes straight to "done".
 */
export function useOnboardingStatus(): OnboardingStatus {
  const { user } = useAuth();

  const profilePhaseDone = !!user?.profileComplete && !!user.preference?.checkInWeekday;

  const goalQuery = useQuery({
    queryKey: ["active-goal"],
    queryFn: getActiveGoal,
    enabled: profilePhaseDone,
    retry: false,
  });

  if (!user) return { isLoading: true, phase: null };
  if (!profilePhaseDone) return { isLoading: false, phase: "profile" };
  if (goalQuery.isLoading) return { isLoading: true, phase: null };
  if (goalQuery.isError) return { isLoading: false, phase: "done" };
  if (!goalQuery.data) return { isLoading: false, phase: "profile" };
  return { isLoading: false, phase: "done" };
}
