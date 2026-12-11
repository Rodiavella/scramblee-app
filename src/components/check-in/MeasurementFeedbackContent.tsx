import { Info, Lightbulb, Sparkles } from "lucide-react-native";
import { View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import type { MeasurementFeedback, MeasurementFeedbackItem } from "@/api/checkIns";
import { useLocale } from "@/i18n";
import type { TranslationKey } from "@/i18n/translate";
import { parseDateOnly } from "@/lib/date-utils";
import { formatFullDayDate } from "@/lib/locale";
import { measurementFeedbackChips, measurementFeedbackVars } from "@/lib/measurement-feedback";
import { colors } from "@/theme/colors";

const TONE_ICON = {
  positive: Sparkles,
  neutral: Info,
  caution: Lightbulb,
} as const;

export function MeasurementFeedbackContent({ feedback }: { feedback: MeasurementFeedback }) {
  const { t, locale } = useLocale();
  const translate = (key: string) => t(key as TranslationKey);

  return (
    <View className="gap-4">
      <View className="gap-3 rounded-md bg-card p-3">
        <View className="gap-0.5">
          {feedback.comparedWithDate && feedback.daysBetween != null && (
            <AppText variant="caption" color="mutedForeground">
              {t("measurementFeedback.comparedWith", {
                date: formatFullDayDate(parseDateOnly(feedback.comparedWithDate), locale),
                days: feedback.daysBetween,
              })}
            </AppText>
          )}
          {feedback.compositionComparedWithDate && feedback.composition && (
            <AppText variant="caption" color="mutedForeground">
              {t("measurementFeedback.compositionComparedWith", {
                date: formatFullDayDate(parseDateOnly(feedback.compositionComparedWithDate), locale),
                days: feedback.composition.daysBetween,
              })}
            </AppText>
          )}
        </View>
        <View className="flex-row flex-wrap gap-2">
          {measurementFeedbackChips(feedback, translate).map((chip) => (
            <View key={chip.key} className="rounded-full bg-muted px-3 py-1">
              <AppText variant="caption">{chip.label}</AppText>
            </View>
          ))}
        </View>
      </View>

      {feedback.items.length > 0 && (
        <View className="gap-4 rounded-md bg-card p-3">
          {feedback.items.map((item, index) => (
            <FeedbackRow key={`${item.code}-${index}`} item={item} translate={translate} />
          ))}
        </View>
      )}

      <AppText variant="caption" color="mutedForeground">
        {t("measurementFeedback.note")}
      </AppText>
    </View>
  );
}

function FeedbackRow({ item, translate }: { item: MeasurementFeedbackItem; translate: (key: string) => string }) {
  const { t } = useLocale();
  const Icon = TONE_ICON[item.tone];
  return (
    <View className="flex-row gap-2">
      <Icon size={18} color={item.tone === "caution" ? colors.primary : colors.foreground} />
      <AppText variant="bodyMd" className="flex-1">
        {t(`measurementFeedback.items.${item.code}` as TranslationKey, measurementFeedbackVars(item.params, translate))}
      </AppText>
    </View>
  );
}
