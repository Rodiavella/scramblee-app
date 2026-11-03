import { Linking, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { useLocale } from "@/i18n";
import type { StepsStatus } from "@/steps/StepsProvider";

type StepsPermissionNoticeProps = {
  status: Exclude<StepsStatus, "granted" | "disabled">;
  onRequestPermission: () => void;
};

/**
 * Content-only (no Card wrapper) so it can sit inside either the
 * Dashboard's half-width steps card or the Activities hub's full-width
 * one — each caller supplies its own title/Card framing above this.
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

  if (status === "denied") {
    return (
      <View className="gap-2">
        <AppText variant="bodySm" color="mutedForeground">
          {t("steps.deniedDescription")}
        </AppText>
        <Button label={t("steps.openSettingsButton")} variant="secondary" onPress={() => void Linking.openSettings()} />
      </View>
    );
  }

  return (
    <View className="gap-2">
      <AppText variant="bodySm" color="mutedForeground">
        {t("steps.permissionDescription")}
      </AppText>
      <Button label={t("steps.permissionButton")} variant="secondary" onPress={onRequestPermission} />
    </View>
  );
}
