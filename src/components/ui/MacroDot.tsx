import { View } from "react-native";
import { colors } from "@/theme/colors";
import { MACRO_COLOR_TOKEN, type Macro } from "@/lib/macros";

/** Ported from fitmate-frontend's components/macro-label.tsx MacroDot. */
export function MacroDot({ macro }: { macro: Macro }) {
  return (
    <View
      style={{
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: colors[MACRO_COLOR_TOKEN[macro]],
      }}
    />
  );
}
