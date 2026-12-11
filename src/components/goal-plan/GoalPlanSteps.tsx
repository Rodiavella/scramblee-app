import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { IntensitySlider } from "@/components/ui/IntensitySlider";
import { MacroDot } from "@/components/ui/MacroDot";
import { Disclosure } from "@/components/onboarding/Disclosure";
import { TextField } from "@/components/ui/TextField";
import { OptionGroup, type OptionItem } from "@/components/onboarding/OptionCard";
import { SelectField } from "@/components/onboarding/SelectField";
import type { GoalPlan } from "@/hooks/useGoalPlan";
import { useLocale } from "@/i18n";
import type { TranslationKey } from "@/i18n/translate";
import { addDays } from "@/lib/date-utils";
import { formatNumber } from "@/lib/format-number";
import {
  classifyGainPace,
  classifyLossPace,
  clamp,
  dailyDeltaFromWeeklyKg,
  PACE_RANGE_IMPERIAL,
  PACE_RANGE_METRIC,
  RECOMP_RANGE_METRIC,
} from "@/lib/goal-calculator";
import { durationWeeksFromMonths, targetBodyFatEquivalentWeightKg } from "@/lib/goal-target";
import { formatMonthYear } from "@/lib/locale";
import { DECIMAL_SEPARATOR, parseDecimalInput, sanitizeDecimalInput } from "@/lib/decimal-input";
import { CARB_MIN_G, FAT_PER_KG_RANGE, GOAL_OPTIONS, PROTEIN_PER_KG_RANGE } from "@/lib/schemas/goal";
import { gPerKgToGPerLb, kgToLb } from "@/lib/units";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import type { Goal } from "@/types/goal";

const DURATION_MONTH_OPTIONS = [1, 2, 3, 4, 6, 9, 12];

export function goalPaceSubtitleKey(goal: Goal): TranslationKey {
  if (goal === "RECOMP") return "onboarding.pace.subtitleRecomp";
  return goal === "LOSE" ? "onboarding.pace.subtitleLose" : "onboarding.pace.subtitleGain";
}

export function GoalObjectiveContent({ plan, showRecompNote }: { plan: GoalPlan; showRecompNote: boolean }) {
  const { t } = useLocale();
  return (
    <>
      <OptionGroup
        value={plan.goal}
        onChange={plan.setGoal}
        options={GOAL_OPTIONS.map<OptionItem<Goal>>((option) => ({
          value: option.value,
          title: t(`onboarding.objective.goalNames.${option.value}`),
          description: t(`onboarding.objective.goalDescriptions.${option.value}`),
          note: option.value === "RECOMP" && showRecompNote ? t("onboarding.objective.recompNote") : undefined,
        }))}
      />
      <Disclosure label={t("onboarding.objective.notSureButton")}>
        {GOAL_OPTIONS.map((option) => (
          <View key={option.value} className="gap-0.5">
            <AppText variant="bodySm" style={{ fontFamily: fontFamily.bold }}>
              {t(`onboarding.objective.goalNames.${option.value}`)}
            </AppText>
            <AppText variant="bodySm" color="mutedForeground">
              {t(`onboarding.objective.help.${option.value}`)}
            </AppText>
          </View>
        ))}
        <AppText variant="caption" color="mutedForeground">
          {t("onboarding.objective.helpFooter")}
        </AppText>
      </Disclosure>
    </>
  );
}

function TargetSection({ plan }: { plan: GoalPlan }) {
  const { t } = useLocale();
  const { isImperial } = plan;
  return (
    <View className="gap-3">
      <SelectField
        label={t("onboarding.pace.targetLabel")}
        value={plan.targetType}
        placeholder={t("common.selectPlaceholder")}
        options={plan.paceTargetOptions()}
        onSelect={plan.setTargetType}
        fallbackValue="NONE"
      />
      {plan.targetType === "WEIGHT" && (
        <TextField
          label={t("onboarding.pace.targetWeightLabel")}
          placeholder={isImperial ? t("onboarding.body.weightUnitImperial") : t("onboarding.body.weightUnit")}
          keyboardType="decimal-pad"
          value={plan.targetWeightInput}
          onChangeText={(text) => {
            const next = sanitizeDecimalInput(text, DECIMAL_SEPARATOR, 2);
            if (next !== null && next.split(DECIMAL_SEPARATOR)[0].length <= 3) plan.setTargetWeightInput(next);
          }}
          error={plan.targetWeightError()}
        />
      )}
      {plan.targetType === "BODY_FAT" && (
        <TextField
          label={t("onboarding.pace.targetBodyFatLabel")}
          placeholder={t("onboarding.bodyFat.fieldUnit")}
          keyboardType="decimal-pad"
          value={plan.targetBodyFatInput}
          onChangeText={(text) => {
            const next = sanitizeDecimalInput(text, DECIMAL_SEPARATOR, 2);
            if (next !== null && next.split(DECIMAL_SEPARATOR)[0].length <= 2) plan.setTargetBodyFatInput(next);
          }}
          error={plan.targetBodyFatError()}
        />
      )}
      {plan.targetType === "DURATION" && (
        <SelectField
          label={t("onboarding.pace.targetDurationLabel")}
          value={String(plan.targetDurationMonths)}
          placeholder={t("common.selectPlaceholder")}
          options={DURATION_MONTH_OPTIONS.map((months) => ({
            value: String(months),
            label: months === 1 ? t("onboarding.pace.durationMonthSingular") : t("onboarding.pace.durationMonthPlural", { months }),
          }))}
          onSelect={(value) => plan.setTargetDurationMonths(Number(value))}
          fallbackValue="3"
        />
      )}
      <TargetProjection plan={plan} />
    </View>
  );
}

function TargetProjection({ plan }: { plan: GoalPlan }) {
  const { t, locale } = useLocale();
  const {
    goal,
    targetType,
    targetWeightInput,
    targetBodyFatInput,
    targetDurationMonths,
    recompRateKgClamped,
    effectiveRateKg,
    targetWeightError,
    targetBodyFatError,
    resolvedBodyFatPercent,
    weightKg,
    isImperial,
  } = plan;
  if (targetType === "WEIGHT" || targetType === "BODY_FAT") {
    const kgPerWeek = goal === "RECOMP" ? Math.abs(recompRateKgClamped) : effectiveRateKg(goal as "LOSE" | "GAIN");
    if (!(kgPerWeek > 0)) return null;
    let deltaKg: number | null = null;
    if (targetType === "WEIGHT") {
      const targetKg = parseDecimalInput(targetWeightInput);
      if (Number.isFinite(targetKg) && !targetWeightError()) deltaKg = Math.abs(weightKg - targetKg);
    } else {
      const targetPct = parseDecimalInput(targetBodyFatInput);
      const currentPct = resolvedBodyFatPercent();
      if (Number.isFinite(targetPct) && currentPct != null && !targetBodyFatError()) {
        const equivalentKg = targetBodyFatEquivalentWeightKg(weightKg, currentPct, targetPct);
        deltaKg = Math.abs(weightKg - equivalentKg);
      }
    }
    if (deltaKg == null) return null;
    const weeks = Math.max(1, Math.round(deltaKg / kgPerWeek));
    const weeksText =
      weeks === 1
        ? t("onboarding.pace.projectionWeekSingular")
        : t("onboarding.pace.projectionWeekPlural", { weeks });
    const arrival = addDays(new Date(), weeks * 7);
    return (
      <View className="gap-1">
        <AppText variant="bodySm" color="mutedForeground">
          {t("onboarding.pace.projectionWillArriveLabel")} {weeksText} (
          {t("onboarding.pace.projectionAround", { monthYear: formatMonthYear(arrival, locale) })})
        </AppText>
        {targetType === "BODY_FAT" && (
          <AppText variant="caption" color="mutedForeground">
            {t("onboarding.pace.projectionBodyFatNote")}
          </AppText>
        )}
        <AppText variant="caption" color="mutedForeground">
          {t("onboarding.pace.projectionRealPaceNote")}
        </AppText>
      </View>
    );
  }
  if (targetType === "DURATION") {
    const kgPerWeek =
      goal === "RECOMP" ? recompRateKgClamped : goal === "GAIN" ? effectiveRateKg("GAIN") : -effectiveRateKg("LOSE");
    const weeks = durationWeeksFromMonths(targetDurationMonths);
    const projectedKg = weightKg + kgPerWeek * weeks;
    const display = isImperial ? kgToLb(projectedKg) : projectedKg;
    const unit = isImperial ? t("onboarding.body.weightUnitImperial") : t("onboarding.body.weightUnit");
    const duration =
      targetDurationMonths === 1
        ? t("onboarding.pace.durationMonthSingular")
        : t("onboarding.pace.durationMonthPlural", { months: targetDurationMonths });
    return (
      <View className="gap-1">
        <AppText variant="bodySm" color="mutedForeground">
          {t("onboarding.pace.projectionByEndOfLabel", { duration })}: {display.toFixed(1).replace(".", ",")} {unit}
        </AppText>
        {goal === "RECOMP" && targetType === "DURATION" && resolvedBodyFatPercent() != null && (
          <AppText variant="caption" color="mutedForeground">
            {t("onboarding.pace.recompBodyFatNote")}
          </AppText>
        )}
        <AppText variant="caption" color="mutedForeground">
          {t("onboarding.pace.projectionRealPaceNote")}
        </AppText>
      </View>
    );
  }
  return null;
}

function DailyGoalRow({ calorieGoal }: { calorieGoal: number }) {
  const { t } = useLocale();
  return (
    <View className="flex-row items-center justify-between">
      <AppText variant="bodySm" color="mutedForeground">
        {t("onboarding.pace.dailyGoalLabel")}
      </AppText>
      <AppText variant="numberMd">
        {formatNumber(calorieGoal)}{" "}
        <AppText variant="label" color="mutedForeground" style={{ fontFamily: fontFamily.bold }}>
          kcal
        </AppText>
      </AppText>
    </View>
  );
}

export function GoalPaceContent({ plan }: { plan: GoalPlan }) {
  const { t } = useLocale();
  const { goal, isImperial, weightKg, calorieGoal } = plan;
  if (!goal || goal === "MAINTAIN") return null;

  const unitLabel = isImperial ? t("onboarding.pace.unitLabelImperial") : t("onboarding.pace.unitLabelMetric");
  const rateDigits = isImperial ? 1 : 2;

  if (goal === "RECOMP") {
    const recompRateKgClamped = plan.recompRateKgClamped;
    const min = plan.recompEffectiveMinKg();
    const max = RECOMP_RANGE_METRIC.max;
    const displayMin = isImperial ? kgToLb(min) : min;
    const displayMax = isImperial ? kgToLb(max) : max;
    const displayValue = isImperial ? kgToLb(recompRateKgClamped) : recompRateKgClamped;
    const dailyDeltaKcal = Math.round(dailyDeltaFromWeeklyKg(Math.abs(recompRateKgClamped)));
    const tone: "deficit" | "maintenance" | "surplus" =
      recompRateKgClamped > 0 ? "surplus" : recompRateKgClamped < 0 ? "deficit" : "maintenance";
    const lineKey: TranslationKey =
      tone === "surplus" ? "onboarding.pace.surplusLine" : tone === "deficit" ? "onboarding.pace.deficitLine" : "onboarding.pace.maintenanceLine";
    const headlineAbs = Math.abs(displayValue).toFixed(rateDigits).replace(".", ",");
    const headlineText = displayValue > 0 ? `+${headlineAbs}` : displayValue < 0 ? `−${headlineAbs}` : headlineAbs;

    return (
      <>
        <View className="items-center gap-3">
          <View className="flex-row items-baseline gap-1">
            <AppText variant="numberDisplay">{headlineText}</AppText>
            <AppText variant="label" color="mutedForeground" style={{ fontFamily: fontFamily.bold }}>
              {unitLabel}
            </AppText>
          </View>
          <IntensitySlider
            value={displayValue}
            onChange={(next) => plan.setRecompRateKg(isImperial ? next * 0.45359237 : next)}
            min={displayMin}
            max={displayMax}
            step={isImperial ? 0.1 : 0.05}
          />
          <View className="w-full flex-row justify-between">
            <AppText variant="caption" color="mutedForeground">
              {t("onboarding.pace.legendDeficit")}
            </AppText>
            <AppText variant="caption" color="mutedForeground">
              {t("onboarding.pace.legendMaintenance")}
            </AppText>
            <AppText variant="caption" color="mutedForeground">
              {t("onboarding.pace.legendSurplus")}
            </AppText>
          </View>
        </View>

        <View className="gap-2 rounded-md bg-card p-4">
          <View className="flex-row items-center justify-between gap-3">
            <AppText variant="bodyMd" style={{ fontFamily: fontFamily.semibold }}>
              {t(lineKey, { kcal: formatNumber(dailyDeltaKcal) })}
            </AppText>
            <View className="rounded-full bg-muted px-2 py-1">
              <AppText variant="caption" style={{ fontFamily: fontFamily.bold }}>
                {t(`onboarding.pace.recompTags.${tone}`)}
              </AppText>
            </View>
          </View>
          <AppText variant="bodySm" color="mutedForeground">
            {t(`onboarding.pace.recompDescriptions.${tone}`)}
          </AppText>
          <View className="h-px bg-border" />
          <DailyGoalRow calorieGoal={calorieGoal} />
        </View>

        <TargetSection plan={plan} />
      </>
    );
  }

  const g = goal;
  const paceRangeMetric = PACE_RANGE_METRIC[g];
  const effectiveMaxKg = plan.paceEffectiveMaxKg(g);
  const rateKgClamped = plan.effectiveRateKg(g);
  const displayRange = isImperial ? PACE_RANGE_IMPERIAL[g] : paceRangeMetric;
  const displayValue = isImperial ? kgToLb(rateKgClamped) : rateKgClamped;
  const displayMax = isImperial ? kgToLb(effectiveMaxKg) : effectiveMaxKg;
  const dailyDeltaKcal = Math.round(dailyDeltaFromWeeklyKg(rateKgClamped));
  const percentPerWeek = (rateKgClamped / weightKg) * 100;
  const paceTone = g === "LOSE" ? classifyLossPace(percentPerWeek) : classifyGainPace(percentPerWeek);
  const lineKey: TranslationKey = g === "GAIN" ? "onboarding.pace.surplusLine" : "onboarding.pace.deficitLine";
  const paceDescription =
    g === "LOSE" ? t(`onboarding.pace.loseDescriptions.${paceTone}`) : t(`onboarding.pace.gainDescriptions.${paceTone === "veryAggressive" ? "aggressive" : paceTone}`);
  const headlineText = displayValue.toFixed(rateDigits).replace(".", ",");

  return (
    <>
      <View className="items-center gap-3">
        <View className="flex-row items-baseline gap-1">
          <AppText variant="numberDisplay">{headlineText}</AppText>
          <AppText variant="label" color="mutedForeground" style={{ fontFamily: fontFamily.bold }}>
            {unitLabel}
          </AppText>
        </View>
        <IntensitySlider
          value={displayValue}
          onChange={(next) => plan.setRateKg(isImperial ? next * 0.45359237 : next)}
          min={displayRange.min}
          max={displayMax}
          step={displayRange.step}
        />
      </View>

      <View className="gap-2 rounded-md bg-card p-4">
        <View className="flex-row items-center justify-between gap-3">
          <AppText variant="bodyMd" style={{ fontFamily: fontFamily.semibold }}>
            {t(lineKey, { kcal: formatNumber(dailyDeltaKcal) })}
          </AppText>
          <View className="rounded-full bg-muted px-2 py-1">
            <AppText variant="caption" style={{ fontFamily: fontFamily.bold }}>
              {t(`onboarding.pace.tags.${paceTone}`)}
            </AppText>
          </View>
        </View>
        <AppText variant="bodySm" color="mutedForeground">
          {paceDescription}
        </AppText>
        <View className="h-px bg-border" />
        <DailyGoalRow calorieGoal={calorieGoal} />
      </View>

      <TargetSection plan={plan} />
    </>
  );
}

export function GoalMacrosContent({ plan }: { plan: GoalPlan }) {
  const { t } = useLocale();
  const { weightKg, isImperial, calorieGoal, currentProtein, currentFat, proteinGoal, carbGoal, fatGoal } = plan;

  function perKgText(amountPerKg: number): string {
    const unit = isImperial ? "lb" : "kg";
    const amount = isImperial ? gPerKgToGPerLb(amountPerKg) : amountPerKg;
    return `${amount.toFixed(1).replace(".", ",")} ${t("onboarding.macros.perKgUnit", { unit })}`;
  }

  const fatKcal = weightKg * currentFat * 9;
  const proteinMaxKcal = Math.max(0, calorieGoal - CARB_MIN_G * 4 - fatKcal);
  const proteinMax = clamp(proteinMaxKcal / 4 / weightKg, PROTEIN_PER_KG_RANGE.min, PROTEIN_PER_KG_RANGE.max);

  const proteinKcal = weightKg * currentProtein * 4;
  const fatMaxKcal = Math.max(0, calorieGoal - CARB_MIN_G * 4 - proteinKcal);
  const fatMax = clamp(fatMaxKcal / 9 / weightKg, FAT_PER_KG_RANGE.min, FAT_PER_KG_RANGE.max);

  const atCarbFloor = carbGoal <= CARB_MIN_G;
  const totalKcalForPct = Math.max(1, proteinGoal * 4 + fatGoal * 9 + carbGoal * 4);
  const proteinPct = Math.round(((proteinGoal * 4) / totalKcalForPct) * 100);
  const fatPct = Math.round(((fatGoal * 9) / totalKcalForPct) * 100);
  const carbPct = Math.max(0, 100 - proteinPct - fatPct);
  const suggestionApplied = plan.isMacroSuggestionApplied();

  return (
    <>
      <View className="gap-2 rounded-md bg-card p-4">
        <AppText variant="label" color="mutedForeground">
          {t("onboarding.macros.dailyGoalLabel")}
        </AppText>
        <AppText variant="numberLg">{formatNumber(calorieGoal)}</AppText>
        <View className="h-2 flex-row overflow-hidden rounded-full">
          <View style={{ flex: Math.max(proteinPct, 0.01), backgroundColor: colors.macroProtein }} />
          <View style={{ flex: Math.max(carbPct, 0.01), backgroundColor: colors.macroCarbs }} />
          <View style={{ flex: Math.max(fatPct, 0.01), backgroundColor: colors.macroFat }} />
        </View>
        <AppText variant="caption" color="mutedForeground">
          {t("onboarding.macros.percentSummary", { protein: proteinPct, carbs: carbPct, fat: fatPct })}
        </AppText>
      </View>

      <View className="flex-row items-center gap-2">
        {suggestionApplied ? (
          <>
            <AppText variant="bodySm" color="mutedForeground">
              {t("onboarding.macros.suggestionApplied")}
            </AppText>
            <Disclosure label={t("onboarding.macros.howWeSuggest")}>
              <AppText variant="bodySm" color="mutedForeground">
                {t("onboarding.macros.suggestionInfo")}
              </AppText>
            </Disclosure>
          </>
        ) : (
          <>
            <AppText variant="bodySm" color="mutedForeground">
              {t("onboarding.macros.customValues")}
            </AppText>
            <Pressable onPress={plan.applyMacroSuggestion}>
              <AppText variant="bodySm" color="primary">
                {t("onboarding.macros.backToSuggestion")}
              </AppText>
            </Pressable>
          </>
        )}
      </View>

      <View className="gap-1">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <MacroDot macro="protein" />
            <AppText variant="label">{t("onboarding.macros.proteinLabel")}</AppText>
          </View>
          <AppText variant="bodySm" color="mutedForeground">
            {perKgText(currentProtein)}
          </AppText>
        </View>
        <IntensitySlider
          value={currentProtein}
          onChange={plan.setProteinPerKg}
          min={PROTEIN_PER_KG_RANGE.min}
          max={proteinMax}
          step={PROTEIN_PER_KG_RANGE.step}
        />
        <AppText variant="caption" color="mutedForeground" style={{ textAlign: "right" }}>
          {t("onboarding.macros.gramsAndKcal", { grams: proteinGoal, kcal: proteinGoal * 4 })}
        </AppText>
      </View>

      <View className="gap-1">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <MacroDot macro="fat" />
            <AppText variant="label">{t("onboarding.macros.fatLabel")}</AppText>
          </View>
          <AppText variant="bodySm" color="mutedForeground">
            {perKgText(currentFat)}
          </AppText>
        </View>
        <IntensitySlider value={currentFat} onChange={plan.setFatPerKg} min={FAT_PER_KG_RANGE.min} max={fatMax} step={FAT_PER_KG_RANGE.step} />
        <AppText variant="caption" color="mutedForeground" style={{ textAlign: "right" }}>
          {t("onboarding.macros.gramsAndKcal", { grams: fatGoal, kcal: fatGoal * 9 })}
        </AppText>
      </View>

      <View className="gap-1">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <MacroDot macro="carbs" />
            <AppText variant="label">{t("onboarding.macros.carbLabel")}</AppText>
          </View>
          <AppText variant="bodyMd">{carbGoal} g</AppText>
        </View>
        <AppText variant="caption" color="mutedForeground" style={{ textAlign: "right" }}>
          {t("onboarding.macros.carbRemainder", { kcal: carbGoal * 4 })}
        </AppText>
        {atCarbFloor && (
          <AppText variant="caption" color="mutedForeground">
            {t("onboarding.macros.carbFloorNote")}
          </AppText>
        )}
      </View>
    </>
  );
}
