import { Copy, Trash2 } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { useLocale } from "@/i18n";
import { colors } from "@/theme/colors";

type LogActionMenuProps = {
  onDuplicate: () => void;
  onRemove: () => void;
  onDismiss: () => void;
  bottomOffset?: number;
};

const MENU_BOTTOM_MARGIN = 16;

export function LogActionMenu({ onDuplicate, onRemove, onDismiss, bottomOffset = MENU_BOTTOM_MARGIN }: LogActionMenuProps) {
  const { t } = useLocale();

  return (
    <>
      <Pressable
        onPress={onDismiss}
        style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
      />
      <View
        style={{ position: "absolute", bottom: bottomOffset, left: 0, right: 0 }}
        className="flex-row overflow-hidden rounded-md bg-card"
      >
        <Pressable
          onPress={onDuplicate}
          className="flex-1 flex-row items-center justify-center gap-2 border-r border-border py-3"
        >
          <Copy size={16} color={colors.foreground} />
          <AppText variant="bodySm">{t("foodDiary.duplicateAction")}</AppText>
        </Pressable>
        <Pressable onPress={onRemove} className="flex-1 flex-row items-center justify-center gap-2 py-3">
          <Trash2 size={16} color={colors.destructive} />
          <AppText variant="bodySm" color="destructive">
            {t("common.remove")}
          </AppText>
        </Pressable>
      </View>
    </>
  );
}
