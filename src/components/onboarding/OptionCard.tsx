import { Info } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { colors } from "@/theme/colors";

export type OptionItem<T extends string> = {
  value: T;
  title: string;
  description?: string;
  note?: string;
};

type OptionGroupProps<T extends string> = {
  value: T | null;
  options: OptionItem<T>[];
  onChange: (value: T) => void;
};

/** Ported from fitmate-frontend's components/onboarding/option-card.tsx —
 * a radiogroup of cards, each with a title/description and an optional
 * note (used for the "recomposição funciona melhor com seu %" hint). */
export function OptionGroup<T extends string>({ value, options, onChange }: OptionGroupProps<T>) {
  return (
    <View className="gap-3">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            className="gap-1 bg-card px-4 py-3"
            style={{ borderRadius: 12, borderWidth: 1.5, borderColor: selected ? colors.primary : "transparent" }}
          >
            <AppText variant="headingMd">{option.title}</AppText>
            {option.description && (
              <AppText variant="bodySm" color="mutedForeground">
                {option.description}
              </AppText>
            )}
            {option.note && (
              <View className="mt-1 flex-row items-start gap-1">
                <Info size={14} color={colors.mutedForeground} style={{ marginTop: 2 }} />
                <AppText variant="caption" color="mutedForeground" className="flex-1">
                  {option.note}
                </AppText>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
