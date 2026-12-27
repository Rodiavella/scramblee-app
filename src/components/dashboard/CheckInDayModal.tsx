import { router } from "expo-router";
import { Modal, Pressable, View } from "react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updatePreference } from "@/api/users";
import { ME_QUERY_KEY, useAuth } from "@/auth/AuthContext";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { useLocale } from "@/i18n";
import { toDateOnlyString } from "@/lib/date-utils";

type CheckInDayModalProps = {
  open: boolean;
  overdueDays?: number | null;
};

export function CheckInDayModal({ open, overdueDays }: CheckInDayModalProps) {
  const { t } = useLocale();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const dismissMutation = useMutation({
    mutationFn: () =>
      updatePreference({
        checkInBannerDismissedDate: toDateOnlyString(new Date()),
      }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY }),
  });

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => dismissMutation.mutate()}>
      <Pressable
        className="flex-1 items-center justify-center bg-black/50 px-6"
        onPress={() => dismissMutation.mutate()}
      >
        <Pressable onPress={() => {}} className="w-full gap-4 rounded-md bg-card p-4">
          <View className="gap-1">
            <AppText variant="headingMd">
              {overdueDays != null
                ? t("checkInDayModal.titleOverdue", {
                    name: user?.firstName ?? "",
                    count: String(overdueDays),
                  })
                : t("checkInDayModal.title", { name: user?.firstName ?? "" })}
            </AppText>
            <AppText variant="bodySm" color="mutedForeground">
              {overdueDays != null
                ? t("checkInDayModal.descriptionOverdue")
                : t("checkInDayModal.description")}
            </AppText>
          </View>
          <View className="flex-row justify-end gap-3">
            <Button
              label={t("checkInDayModal.later")}
              variant="ghost"
              disabled={dismissMutation.isPending}
              onPress={() => dismissMutation.mutate()}
            />
            <Button
              label={t("checkInDayModal.checkInNow")}
              onPress={() => router.push("/check-in")}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
