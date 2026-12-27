import { useAuth } from "@/auth/AuthContext";
import { useLatestCheckIn } from "@/hooks/dashboard/useLatestCheckIn";
import {
  checkInOverdueDays,
  daysUntilNextCheckIn,
  MIN_CHECK_IN_INTERVAL_DAYS,
  naiveDateTimeDay,
} from "@/lib/date-utils";

export function useDaysUntilCheckIn() {
  const { user } = useAuth();
  const latestCheckInQuery = useLatestCheckIn(!!user);
  const weekday = user?.preference?.checkInWeekday;
  const latest = latestCheckInQuery.data;
  const lastCheckInDate =
    latest && !latest.onboarding ? naiveDateTimeDay(latest.date) : null;
  const daysUntilCheckIn =
    weekday && latestCheckInQuery.isSuccess
      ? daysUntilNextCheckIn(lastCheckInDate, weekday, MIN_CHECK_IN_INTERVAL_DAYS)
      : null;
  const overdueDays =
    weekday && latestCheckInQuery.isSuccess
      ? checkInOverdueDays(lastCheckInDate, weekday, MIN_CHECK_IN_INTERVAL_DAYS)
      : null;
  return { daysUntilCheckIn, overdueDays, latestCheckInQuery };
}
