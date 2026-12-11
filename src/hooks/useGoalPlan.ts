import { useState } from "react";
import { useLocale } from "@/i18n";
import { parseDecimalInput } from "@/lib/decimal-input";
import {
  calculateCalorieGoal,
  calculateMacroGoals,
  clamp,
  dailyDeltaFromWeeklyKg,
  PACE_RANGE_METRIC,
  RECOMP_RANGE_METRIC,
  weeklyChangeKg,
} from "@/lib/goal-calculator";
import { minHealthyWeightKg } from "@/lib/goal-target";
import { MACRO_SUGGESTIONS } from "@/lib/schemas/goal";
import { kgToLb } from "@/lib/units";
import type { Goal, GoalTargetType } from "@/types/goal";
import type { Sex } from "@/types/user";

const MIN_FLOOR_FEMALE_KCAL = 1200;
const MIN_FLOOR_MALE_KCAL = 1500;

export type GoalPlanInput = {
  weightKg: number;
  heightCm: number;
  tdee: number;
  bmr: number;
  sex: Sex | null;
  isImperial: boolean;
  getCurrentBodyFatPercent: () => number | null;
};

export function useGoalPlan({
  weightKg,
  heightCm,
  tdee,
  bmr,
  sex,
  isImperial,
  getCurrentBodyFatPercent,
}: GoalPlanInput) {
  const { t } = useLocale();
  const resolvedBodyFatPercent = getCurrentBodyFatPercent;
  const [goal, setGoal] = useState<Goal | null>(null);
  const [rateKg, setRateKg] = useState<number | null>(null);
  const [recompRateKg, setRecompRateKg] = useState(0);
  const [targetType, setTargetType] = useState<GoalTargetType>("NONE");
  const [targetWeightInput, setTargetWeightInput] = useState("");
  const [targetBodyFatInput, setTargetBodyFatInput] = useState("");
  const [targetDurationMonths, setTargetDurationMonths] = useState(3);
  const [proteinPerKg, setProteinPerKg] = useState<number | null>(null);
  const [fatPerKg, setFatPerKg] = useState<number | null>(null);

  if (goal && proteinPerKg === null) setProteinPerKg(MACRO_SUGGESTIONS[goal].protein);
  if (goal && fatPerKg === null) setFatPerKg(MACRO_SUGGESTIONS[goal].fat);

  function paceFloorKcal(): number {
    return Math.max(bmr, sex === "FEMALE" ? MIN_FLOOR_FEMALE_KCAL : MIN_FLOOR_MALE_KCAL);
  }

  function paceEffectiveMaxKg(g: "LOSE" | "GAIN"): number {
    const range = PACE_RANGE_METRIC[g];
    if (g !== "LOSE") return range.max;
    return clamp(weeklyChangeKg(tdee - paceFloorKcal()), range.min, range.max);
  }

  function effectiveRateKg(g: "LOSE" | "GAIN"): number {
    const range = PACE_RANGE_METRIC[g];
    const raw = rateKg ?? range.initial;
    return clamp(raw, range.min, paceEffectiveMaxKg(g));
  }

  function recompEffectiveMinKg(): number {
    return Math.max(RECOMP_RANGE_METRIC.min, -weeklyChangeKg(Math.max(0, tdee - paceFloorKcal())));
  }

  const recompRateKgClamped = clamp(recompRateKg, recompEffectiveMinKg(), RECOMP_RANGE_METRIC.max);

  function computeDeltaMagnitude(): number {
    if (!goal || goal === "MAINTAIN") return 0;
    if (goal === "RECOMP") return -dailyDeltaFromWeeklyKg(recompRateKgClamped);
    return dailyDeltaFromWeeklyKg(effectiveRateKg(goal));
  }

  const deltaMagnitude = computeDeltaMagnitude();
  const calorieGoal = goal ? calculateCalorieGoal(goal, tdee, deltaMagnitude) : tdee;
  const currentProtein = proteinPerKg ?? MACRO_SUGGESTIONS[goal ?? "MAINTAIN"].protein;
  const currentFat = fatPerKg ?? MACRO_SUGGESTIONS[goal ?? "MAINTAIN"].fat;
  const { proteinGoal, carbGoal, fatGoal } = calculateMacroGoals(calorieGoal, weightKg, currentProtein, currentFat);

  function isMacroSuggestionApplied(): boolean {
    const suggestion = MACRO_SUGGESTIONS[goal ?? "MAINTAIN"];
    return Math.abs(currentProtein - suggestion.protein) < 0.05 && Math.abs(currentFat - suggestion.fat) < 0.05;
  }

  function applyMacroSuggestion() {
    const suggestion = MACRO_SUGGESTIONS[goal ?? "MAINTAIN"];
    setProteinPerKg(suggestion.protein);
    setFatPerKg(suggestion.fat);
  }

  function paceTargetOptions(): { value: GoalTargetType; label: string }[] {
    const options: { value: GoalTargetType; label: string }[] = [];
    if (goal === "LOSE" || goal === "GAIN") {
      options.push({ value: "WEIGHT", label: t("onboarding.pace.targetWeightOption") });
    }
    if ((goal === "LOSE" || goal === "RECOMP") && resolvedBodyFatPercent() != null) {
      options.push({ value: "BODY_FAT", label: t("onboarding.pace.targetBodyFatOption") });
    }
    options.push({ value: "DURATION", label: t("onboarding.pace.targetDurationOption") });
    options.push({ value: "NONE", label: t("onboarding.pace.targetNoneOption") });
    return options;
  }

  function targetWeightError(): string | undefined {
    if (targetWeightInput === "") return undefined;
    const targetKg = parseDecimalInput(targetWeightInput);
    if (!Number.isFinite(targetKg)) return undefined;
    const unit = isImperial ? t("onboarding.body.weightUnitImperial") : t("onboarding.body.weightUnit");
    const currentDisplay = isImperial ? kgToLb(weightKg) : weightKg;
    const currentStr = currentDisplay.toFixed(1).replace(".", ",");
    if (goal === "LOSE") {
      if (targetKg >= weightKg) return t("onboarding.pace.targetWeightBelowCurrent", { value: currentStr, unit });
      const minHealthy = minHealthyWeightKg(heightCm);
      if (targetKg < minHealthy) {
        const minDisplay = isImperial ? kgToLb(minHealthy) : minHealthy;
        return t("onboarding.pace.targetWeightBelowHealthy", {
          value: minDisplay.toFixed(1).replace(".", ","),
          unit,
        });
      }
    }
    if (goal === "GAIN" && targetKg <= weightKg) {
      return t("onboarding.pace.targetWeightAboveCurrent", { value: currentStr, unit });
    }
    return undefined;
  }

  function targetBodyFatError(): string | undefined {
    if (targetBodyFatInput === "") return undefined;
    const targetPct = parseDecimalInput(targetBodyFatInput);
    if (!Number.isFinite(targetPct)) return undefined;
    if (targetPct < 3 || targetPct > 60) return t("onboarding.bodyFat.fieldError");
    const currentPct = resolvedBodyFatPercent();
    if (currentPct != null && targetPct >= currentPct) {
      return t("onboarding.pace.targetBodyFatAboveCurrent", { value: currentPct.toFixed(1).replace(".", ",") });
    }
    return undefined;
  }

  function targetFields() {
    return targetFieldsFor(targetType, targetWeightInput, targetBodyFatInput, targetDurationMonths, isImperial);
  }

  return {
    weightKg,
    isImperial,
    tdee,
    goal,
    setGoal,
    rateKg,
    setRateKg,
    recompRateKg,
    setRecompRateKg,
    targetType,
    setTargetType,
    targetWeightInput,
    setTargetWeightInput,
    targetBodyFatInput,
    setTargetBodyFatInput,
    targetDurationMonths,
    setTargetDurationMonths,
    proteinPerKg,
    setProteinPerKg,
    fatPerKg,
    setFatPerKg,
    paceEffectiveMaxKg,
    effectiveRateKg,
    recompEffectiveMinKg,
    recompRateKgClamped,
    deltaMagnitude,
    calorieGoal,
    currentProtein,
    currentFat,
    proteinGoal,
    carbGoal,
    fatGoal,
    isMacroSuggestionApplied,
    applyMacroSuggestion,
    paceTargetOptions,
    targetWeightError,
    targetBodyFatError,
    resolvedBodyFatPercent,
    targetFields,
  };
}

export type GoalPlan = ReturnType<typeof useGoalPlan>;

export function targetFieldsFor(
  type: GoalTargetType,
  targetWeightInput: string,
  targetBodyFatInput: string,
  targetDurationMonths: number,
  isImperial: boolean,
): {
  targetType?: GoalTargetType;
  targetWeightKg?: number;
  targetBodyFatPercent?: number;
  targetDurationMonths?: number;
} {
  if (type === "WEIGHT" && targetWeightInput !== "") {
    const value = parseDecimalInput(targetWeightInput);
    if (Number.isFinite(value)) {
      return { targetType: "WEIGHT", targetWeightKg: isImperial ? value * 0.45359237 : value };
    }
  }
  if (type === "BODY_FAT" && targetBodyFatInput !== "") {
    const value = parseDecimalInput(targetBodyFatInput);
    if (Number.isFinite(value)) return { targetType: "BODY_FAT", targetBodyFatPercent: value };
  }
  if (type === "DURATION") {
    return { targetType: "DURATION", targetDurationMonths };
  }
  return { targetType: "NONE" };
}
