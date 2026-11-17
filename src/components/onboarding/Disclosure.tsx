import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { colors } from "@/theme/colors";

type DisclosureProps = {
  label: string;
  children: React.ReactNode;
};

/** A ghost "label + chevron" row that reveals `children` below it when
 * tapped — used for onboarding's "Como calculamos?"/"Como sugerimos?"/
 * "Não sabe qual escolher?" expandable sections. */
export function Disclosure({ label, children }: DisclosureProps) {
  const [open, setOpen] = useState(false);

  return (
    <View className="items-center gap-3">
      <Pressable onPress={() => setOpen((value) => !value)} className="flex-row items-center gap-1 self-center">
        <AppText variant="bodySm" color="mutedForeground">
          {label}
        </AppText>
        {open ? (
          <ChevronUp size={16} color={colors.mutedForeground} />
        ) : (
          <ChevronDown size={16} color={colors.mutedForeground} />
        )}
      </Pressable>
      {open && <View className="w-full gap-2">{children}</View>}
    </View>
  );
}
