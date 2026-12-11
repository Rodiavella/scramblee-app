import { useAuth } from "@/auth/AuthContext";
import { useLatestCheckIn } from "@/hooks/dashboard/useLatestCheckIn";
import { daysUntilNextCheckIn, MIN_CHECK_IN_INTERVAL_DAYS, naiveDateTimeDay } from "@/lib/date-utils";

export function useDaysUntilCheckIn() {
  const { user } = useAuth();
  const latestCheckInQuery = useLatestCheckIn(!!user);
  const weekday = user?.preference?.checkInWeekday;
  const latest = latestCheckInQuery.data;
  const daysUntilCheckIn =
    weekday && latestCheckInQuery.isSuccess
      ? daysUntilNextCheckIn(
          latest && !latest.onboarding ? naiveDateTimeDay(latest.date) : null,
          weekday,
          MIN_CHECK_IN_INTERVAL_DAYS,
        )
      : null;
  return { daysUntilCheckIn, latestCheckInQuery };
}
