import { Linking } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { useLocale } from "@/i18n";
import type { StepsStatus } from "@/steps/StepsProvider";

type StepsPermissionNoticeProps = {
  status: Exclude<StepsStatus, "granted" | "disabled" | "manual">;
  onRequestPermission: () => void;
};

export function StepsPermissionNotice({ status, onRequestPermission }: StepsPermissionNoticeProps) {
  const { t } = useLocale();

  if (status === "checking") {
    return (
      <AppText variant="bodySm" color="mutedForeground">
        {t("steps.checking")}
      </AppText>
    );
  }

  if (status === "unavailable") {
    return (
      <AppText variant="bodySm" color="mutedForeground">
        {t("steps.unavailable")}
      </AppText>
    );
  }

  return (
    <Button
      label={t("steps.allowButton")}
      variant="secondary"
      onPress={status === "denied" ? () => void Linking.openSettings() : onRequestPermission}
    />
  );
}
