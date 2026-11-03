import { Linking } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { useLocale } from "@/i18n";
import type { StepsStatus } from "@/steps/StepsProvider";

type StepsPermissionNoticeProps = {
  status: Exclude<StepsStatus, "granted" | "disabled">;
  onRequestPermission: () => void;
};

/**
 * No explanatory text here on purpose — that only lives in onboarding's
 * goals screen, where permission is actually requested for the first
 * time. By the time a user sees this card again (denied, or revisiting
 * after declining), they've already seen the explanation once; this is
 * just the way back in, a single "Permitir acesso" button regardless of
 * whether the underlying action is re-prompting (undetermined) or
 * opening Settings (denied, since iOS won't re-prompt once declined).
 */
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
