import { useEffect, useState } from "react";
import { router } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Pencil } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { InfoTip } from "@/components/ui/InfoTip";
import { IntensitySlider } from "@/components/ui/IntensitySlider";
import { MacroDot } from "@/components/ui/MacroDot";
import { OptionListSheet } from "@/components/ui/OptionListSheet";
import { Disclosure } from "@/components/onboarding/Disclosure";
import { NumericInput } from "@/components/onboarding/NumericInput";
import { NumericInputCompact } from "@/components/onboarding/NumericInputCompact";
import { OnboardingStep } from "@/components/onboarding/OnboardingStep";
import { OptionGroup, type OptionItem } from "@/components/onboarding/OptionCard";
import { SegmentedControl } from "@/components/onboarding/SegmentedControl";
import { SelectField } from "@/components/onboarding/SelectField";
import { Stepper } from "@/components/onboarding/Stepper";
import {
  getLatestCheckIn,
  previewSkinfoldBodyFat,
  saveOnboardingCheckIn,
} from "@/api/checkIns";
import { ApiError } from "@/api/client";
import { createUserGoal, getActiveGoal } from "@/api/userGoals";
import { savePersonalProfile, savePhysicalProfile, updatePreference } from "@/api/users";
import { ME_QUERY_KEY, useAuth } from "@/auth/AuthContext";
import { useLocale } from "@/i18n";
import type { TranslationKey } from "@/i18n/translate";
import { deriveActivityLevel, DAILY_ROUTINE_OPTIONS, type DailyRoutine } from "@/lib/activity-level";
import { BODY_FAT_METHOD_OPTIONS } from "@/lib/body-fat-method";
import { addDays, daysUntilWeekdayFrom } from "@/lib/date-utils";
import { parseDecimalInput } from "@/lib/decimal-input";
import { formatNumber } from "@/lib/format-number";
import {
  calculateCalorieGoal,
  calculateMacroGoals,
  classifyGainPace,
  classifyLossPace,
  clamp,
  dailyDeltaFromWeeklyKg,
  PACE_RANGE_IMPERIAL,
  PACE_RANGE_METRIC,
  RECOMP_RANGE_METRIC,
  roundToOneDecimal,
  weeklyChangeKg,
} from "@/lib/goal-calculator";
import { durationWeeksFromMonths, minHealthyWeightKg, targetBodyFatEquivalentWeightKg } from "@/lib/goal-target";
import { calculateWaterGoalMl, formatFlOzValue, formatLitersValue, WHO_WATER_ML_PER_KG_MIN } from "@/lib/hydration";
import { formatFullDayDate, formatMonthYear } from "@/lib/locale";
import {
  CARB_MIN_G,
  FAT_PER_KG_RANGE,
  GOAL_OPTIONS,
  MACRO_SUGGESTIONS,
  PROTEIN_PER_KG_RANGE,
} from "@/lib/schemas/goal";
import {
  SEVEN_SITE_SKINFOLD_FIELDS,
  SKINFOLD_MAX,
  SKINFOLD_MIN,
  SKINFOLD_PROTOCOL_OPTIONS,
  skinfoldFieldsForFormula,
  type SkinfoldField,
} from "@/lib/skinfold";
import { feetInchesToCm, gPerKgToGPerLb, kgToLb } from "@/lib/units";
import { DAY_OF_WEEK_OPTIONS } from "@/lib/workout-constants";
import { useSteps } from "@/steps/StepsProvider";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import type { BodyFatMethod, SkinfoldFormula } from "@/types/checkIn";
import type { Goal, GoalTargetType } from "@/types/goal";
import type { ActivityLevel, MeasurementSystem, Sex, Weekday } from "@/types/user";

const MIN_FLOOR_FEMALE_KCAL = 1200;
const MIN_FLOOR_MALE_KCAL = 1500;
const DEFAULT_WATER_ML_PER_KG = WHO_WATER_ML_PER_KG_MIN;
const ML_PER_FL_OZ = 29.5735295625;
const STEPS_GOAL_RANGE = { min: 2000, max: 20000, step: 500, initial: 8000 };
const WATER_LITERS_RANGE = { min: 1.0, max: 5.0, step: 0.1 };
const WATER_FL_OZ_STEP = 4;
const WATER_FL_OZ_RANGE = {
  min: Math.round(((WATER_LITERS_RANGE.min * 1000) / ML_PER_FL_OZ) / WATER_FL_OZ_STEP) * WATER_FL_OZ_STEP,
  max: Math.round(((WATER_LITERS_RANGE.max * 1000) / ML_PER_FL_OZ) / WATER_FL_OZ_STEP) * WATER_FL_OZ_STEP,
};
const DURATION_MONTH_OPTIONS = [1, 2, 3, 4, 6, 9, 12];

const SCREEN_ORDER = [
  "units",
  "body",
  "bodyFat",
  "routine",
  "days",
  "energy",
  "objective",
  "pace",
  "macros",
  "goals",
  "summary",
  "checkIn",
] as const;

type ScreenId = (typeof SCREEN_ORDER)[number];

const MEASUREMENT_SYSTEM_OPTIONS: { value: MeasurementSystem; titleKey: TranslationKey; descriptionKey: TranslationKey }[] = [
  { value: "METRIC", titleKey: "onboarding.units.metricTitle", descriptionKey: "onboarding.units.metricDescription" },
  { value: "IMPERIAL", titleKey: "onboarding.units.imperialTitle", descriptionKey: "onboarding.units.imperialDescription" },
];

const SEX_OPTIONS: { value: Sex; titleKey: TranslationKey }[] = [
  { value: "FEMALE", titleKey: "onboarding.body.sexFemale" },
  { value: "MALE", titleKey: "onboarding.body.sexMale" },
];

const ROUTINE_OPTIONS: { value: DailyRoutine; titleKey: TranslationKey; descriptionKey: TranslationKey }[] =
  DAILY_ROUTINE_OPTIONS.map((option) => {
    if (option.value === "SEATED") {
      return { value: option.value, titleKey: "onboarding.routine.sitting", descriptionKey: "onboarding.routine.sittingDescription" };
    }
    if (option.value === "STANDING") {
      return { value: option.value, titleKey: "onboarding.routine.standing", descriptionKey: "onboarding.routine.standingDescription" };
    }
    return { value: option.value, titleKey: "onboarding.routine.physical", descriptionKey: "onboarding.routine.physicalDescription" };
  });

const EMPTY_SKINFOLD_VALUES: Record<SkinfoldField, string> = SEVEN_SITE_SKINFOLD_FIELDS.reduce(
  (acc, field) => ({ ...acc, [field]: "" }),
  {} as Record<SkinfoldField, string>,
);

function initialIndexFromCheckpoint(checkpoint: string | null | undefined): number {
  if (!checkpoint) return 0;
  const index = SCREEN_ORDER.indexOf(checkpoint as ScreenId);
  return index === -1 ? 0 : Math.min(index + 1, SCREEN_ORDER.length - 1);
}

// Validated in metric regardless of the chosen measurementSystem — the
// screens convert an imperial input to its metric equivalent first,
// then check it against these same bounds (single source of truth for
// "what's a valid value", independent of display unit).
function isHeightCmValid(cm: number): boolean {
  return Number.isFinite(cm) && cm >= 120 && cm <= 230;
}

function isWeightKgValid(kg: number): boolean {
  return Number.isFinite(kg) && kg >= 29.9 && kg <= 300;
}

function isBodyFatValid(value: string): boolean {
  if (value === "") return true;
  const n = parseDecimalInput(value);
  return Number.isFinite(n) && n >= 3 && n <= 60;
}

function isSkinfoldValueValid(value: string): boolean {
  if (value === "") return false;
  const n = parseDecimalInput(value);
  return Number.isFinite(n) && n >= SKINFOLD_MIN && n <= SKINFOLD_MAX;
}

// Small numeric tolerance for "did this field actually change from what the
// server already has" checks — avoids a spurious "changed" from imperial
// round-trip conversion or decoding float noise, without masking a real edit.
function numbersEqual(a: number | null | undefined, b: number | null | undefined, epsilon = 0.05): boolean {
  if (a == null || b == null) return a == null && b == null;
  return Math.abs(a - b) <= epsilon;
}

function SummaryCard({
  label,
  editLabel,
  onEdit,
  children,
}: {
  label: string;
  editLabel: string;
  onEdit: () => void;
  children: React.ReactNode;
}) {
  return (
    <View className="gap-2 rounded-md bg-card p-4">
      <View className="flex-row items-center justify-between">
        <AppText variant="label" color="mutedForeground">
          {label}
        </AppText>
        <Pressable onPress={onEdit} className="flex-row items-center gap-1">
          <Pencil size={14} color={colors.mutedForeground} />
          <AppText variant="bodySm" color="mutedForeground">
            {editLabel}
          </AppText>
        </Pressable>
      </View>
      {children}
    </View>
  );
}

/**
 * Mobile port of fitmate-frontend's ProfileWizard (components/onboarding/
 * profile-wizard.tsx), brought to full parity with the web app: imperial
 * unit support, the skinfold body-fat calculator, the pace screen's
 * target/projection sub-flow, and the editable-by-card summary screen.
 *
 * Resume: only screens that persist something of their own write an
 * `onboardingStep` checkpoint (units, body, bodyFat, days, macros,
 * checkIn) — routine/energy/objective/pace/goals/summary are pure UI
 * with nothing to lose if the app is killed mid-screen, so re-doing one
 * screen on resume is an acceptable simplification instead of a
 * client-side draft.
 */
export default function OnboardingScreen() {
  const auth = useAuth();
  const user = auth.user;
  const { t, locale } = useLocale();
  const queryClient = useQueryClient();
  const steps = useSteps();

  const [stepIndex, setStepIndex] = useState(() =>
    initialIndexFromCheckpoint(user?.preference?.onboardingStep),
  );

  const [measurementSystem, setMeasurementSystem] = useState<MeasurementSystem>(
    user?.preference?.measurementSystem ?? "METRIC",
  );
  const [sex, setSex] = useState<Sex | null>(user?.sex ?? null);
  const [heightInput, setHeightInput] = useState(user?.height ? String(Math.round(user.height)) : "");
  const [heightFeetInput, setHeightFeetInput] = useState("");
  const [heightInchesInput, setHeightInchesInput] = useState("");
  const [weightInput, setWeightInput] = useState("");
  const [weightLbInput, setWeightLbInput] = useState("");

  const [bodyFatMode, setBodyFatMode] = useState<"MANUAL" | "SKINFOLD">("MANUAL");
  const [bodyFatInput, setBodyFatInput] = useState("");
  const [bodyFatMethod, setBodyFatMethod] = useState<BodyFatMethod | null>(null);
  const [skinfoldProtocol, setSkinfoldProtocol] = useState<SkinfoldFormula>("SKINFOLD_3_SITE");
  const [skinfoldValues, setSkinfoldValues] = useState<Record<SkinfoldField, string>>(EMPTY_SKINFOLD_VALUES);
  const [debouncedSkinfoldKey, setDebouncedSkinfoldKey] = useState("");

  const [dailyRoutine, setDailyRoutine] = useState<DailyRoutine | null>(null);
  const [exerciseDays, setExerciseDays] = useState(0);
  const [goal, setGoal] = useState<Goal | null>(null);

  const [rateKg, setRateKg] = useState<number | null>(null);
  const [recompRateKg, setRecompRateKg] = useState(0);
  const [targetType, setTargetType] = useState<GoalTargetType>("NONE");
  const [targetWeightInput, setTargetWeightInput] = useState("");
  const [targetBodyFatInput, setTargetBodyFatInput] = useState("");
  const [targetDurationMonths, setTargetDurationMonths] = useState(3);

  const [proteinPerKg, setProteinPerKg] = useState<number | null>(null);
  const [fatPerKg, setFatPerKg] = useState<number | null>(null);

  const [stepsGoal, setStepsGoal] = useState(STEPS_GOAL_RANGE.initial);
  const [waterMlPerKg, setWaterMlPerKg] = useState(DEFAULT_WATER_ML_PER_KG);

  const [checkInWeekday, setCheckInWeekday] = useState<Weekday | null>(null);
  const [weekdaySheetOpen, setWeekdaySheetOpen] = useState(false);

  const [editReturnIndex, setEditReturnIndex] = useState<number | null>(null);
  const [goalHydrated, setGoalHydrated] = useState(false);
  const [bodyFatHydrated, setBodyFatHydrated] = useState(false);

  const checkInQuery = useQuery({
    queryKey: ["onboarding-latest-check-in"],
    queryFn: getLatestCheckIn,
  });

  const activeGoalQuery = useQuery({
    queryKey: ["active-goal"],
    queryFn: getActiveGoal,
  });

  // Derived-state-during-render (not useEffect) by design — the React
  // Compiler's set-state-in-effect rule forbids a synchronous setState
  // inside useEffect; this is the sanctioned "adjust state when an input
  // changes" pattern instead. Each guard is self-limiting: once the
  // target field is no longer empty/null, the condition stops matching.
  if (weightInput === "" && checkInQuery.data?.weight != null) {
    setWeightInput(String(checkInQuery.data.weight).replace(".", ","));
  }
  if (bodyFatInput === "" && checkInQuery.data?.bodyFatPercent != null) {
    setBodyFatInput(String(checkInQuery.data.bodyFatPercent).replace(".", ","));
  }

  // bodyFatMethod/bodyFatMode/skinfoldProtocol/skinfoldValues have no
  // "empty means not-yet-hydrated" field to self-limit on (bodyFatMode
  // defaults to "MANUAL", skinfoldValues is a fresh object each render if
  // rebuilt unconditionally), so this needs a dedicated once-only flag
  // rather than the field-emptiness guards above.
  if (!bodyFatHydrated && checkInQuery.data !== undefined) {
    const savedCheckIn = checkInQuery.data;
    if (savedCheckIn?.bodyFatMethod) {
      setBodyFatMethod(savedCheckIn.bodyFatMethod);
    }
    if (savedCheckIn?.bodyFatMethod === "SKINFOLD_CALIPER") {
      setBodyFatMode("SKINFOLD");
      const formula = user?.preference?.bodyFatFormula;
      if (formula === "SKINFOLD_3_SITE" || formula === "SKINFOLD_7_SITE") {
        setSkinfoldProtocol(formula);
      }
      const nextValues: Record<SkinfoldField, string> = { ...EMPTY_SKINFOLD_VALUES };
      for (const field of SEVEN_SITE_SKINFOLD_FIELDS) {
        const value = savedCheckIn[field];
        if (value != null) nextValues[field] = String(value).replace(".", ",");
      }
      setSkinfoldValues(nextValues);
    }
    setBodyFatHydrated(true);
  }

  if (goal && proteinPerKg === null) setProteinPerKg(MACRO_SUGGESTIONS[goal].protein);
  if (goal && fatPerKg === null) setFatPerKg(MACRO_SUGGESTIONS[goal].fat);

  useEffect(() => {
    const handle = setTimeout(() => {
      setDebouncedSkinfoldKey(JSON.stringify({ protocol: skinfoldProtocol, values: skinfoldValues, sex }));
    }, 400);
    return () => clearTimeout(handle);
  }, [skinfoldProtocol, skinfoldValues, sex]);

  const screen = SCREEN_ORDER[stepIndex];
  const isEditing = editReturnIndex !== null;

  function startEdit(targetId: ScreenId) {
    setEditReturnIndex(stepIndex);
    setStepIndex(SCREEN_ORDER.indexOf(targetId));
  }

  function handleCancelEdit() {
    if (editReturnIndex !== null) setStepIndex(editReturnIndex);
    setEditReturnIndex(null);
  }

  function goNext() {
    if (editReturnIndex !== null) {
      if (screen === "objective") {
        const nextId: ScreenId = goal && goal !== "MAINTAIN" ? "pace" : "macros";
        setStepIndex(SCREEN_ORDER.indexOf(nextId));
        return;
      }
      if (screen === "pace") {
        setStepIndex(SCREEN_ORDER.indexOf("macros"));
        return;
      }
      setStepIndex(editReturnIndex);
      setEditReturnIndex(null);
      return;
    }
    let nextIndex = stepIndex + 1;
    if (screen === "objective" && goal === "MAINTAIN") nextIndex = SCREEN_ORDER.indexOf("macros");
    setStepIndex(Math.min(nextIndex, SCREEN_ORDER.length - 1));
  }

  function goBack() {
    let prevIndex = stepIndex - 1;
    if (screen === "macros" && goal === "MAINTAIN") prevIndex = SCREEN_ORDER.indexOf("objective");
    setStepIndex(Math.max(prevIndex, 0));
  }

  const isImperial = measurementSystem === "IMPERIAL";
  const weightKg = isImperial
    ? weightLbInput !== ""
      ? kgFromLbInput(weightLbInput)
      : (user?.weight ?? 70)
    : weightInput !== ""
      ? parseDecimalInput(weightInput)
      : (user?.weight ?? 70);
  const heightCm = isImperial
    ? feetInchesToCm(Number(heightFeetInput) || 0, parseDecimalInput(heightInchesInput) || 0)
    : Number(heightInput);

  function kgFromLbInput(value: string): number {
    return parseDecimalInput(value) * 0.45359237;
  }

  function setWaterLiters(nextLiters: number) {
    const nextMl = nextLiters * 1000;
    setWaterMlPerKg(Math.round((nextMl / weightKg) * 100) / 100);
  }

  function setWaterFlOz(nextFlOz: number) {
    const nextMl = nextFlOz * ML_PER_FL_OZ;
    setWaterMlPerKg(Math.round((nextMl / weightKg) * 100) / 100);
  }

  function perKgText(amountPerKg: number): string {
    const unit = isImperial ? "lb" : "kg";
    const amount = isImperial ? gPerKgToGPerLb(amountPerKg) : amountPerKg;
    return `${amount.toFixed(1).replace(".", ",")} ${t("onboarding.macros.perKgUnit", { unit })}`;
  }

  const tdee = user?.tdee ?? 0;
  const bmr = user?.basalMetabolicRate ?? 0;

  // Resuming onboarding past the point where a UserGoal already exists
  // (e.g. the server checkpoint is already "macros"+) never rehydrates
  // goal/proteinPerKg/fatPerKg/rate — a fresh mount otherwise lands on
  // goals/summary/checkIn with `goal` still null locally. Hydrate once
  // from the active UserGoal so editing a summary card (which assumes
  // `goal` is already set) doesn't operate on stale/empty state.
  if (!goalHydrated && activeGoalQuery.data) {
    const activeGoal = activeGoalQuery.data;
    if (goal === null) {
      setGoal(activeGoal.goal);
      setProteinPerKg(roundToOneDecimal(activeGoal.proteinGoal / weightKg));
      setFatPerKg(roundToOneDecimal(activeGoal.fatGoal / weightKg));
      if (activeGoal.goal === "RECOMP") {
        setRecompRateKg(weeklyChangeKg(tdee - activeGoal.calorieGoal));
      } else if (activeGoal.goal === "LOSE") {
        setRateKg(weeklyChangeKg(tdee - activeGoal.calorieGoal));
      } else if (activeGoal.goal === "GAIN") {
        setRateKg(weeklyChangeKg(activeGoal.calorieGoal - tdee));
      }
      if (activeGoal.targetType) {
        setTargetType(activeGoal.targetType);
        if (activeGoal.targetWeightKg != null) {
          const displayKg = isImperial ? kgToLb(activeGoal.targetWeightKg) : activeGoal.targetWeightKg;
          setTargetWeightInput(String(roundToOneDecimal(displayKg)).replace(".", ","));
        }
        if (activeGoal.targetBodyFatPercent != null) {
          setTargetBodyFatInput(String(activeGoal.targetBodyFatPercent).replace(".", ","));
        }
        if (activeGoal.targetDurationMonths != null) {
          setTargetDurationMonths(activeGoal.targetDurationMonths);
        }
      }
    }
    setGoalHydrated(true);
  }

  function resolvedBodyFatPercent(): number | null {
    if (bodyFatMode === "SKINFOLD") return skinfoldPreview;
    if (bodyFatInput !== "") {
      const n = parseDecimalInput(bodyFatInput);
      return Number.isFinite(n) ? n : null;
    }
    return checkInQuery.data?.bodyFatPercent ?? null;
  }

  const requiredSkinfoldSites = sex ? skinfoldFieldsForFormula(skinfoldProtocol, sex) : [];
  const skinfoldComplete =
    requiredSkinfoldSites.length > 0 && requiredSkinfoldSites.every((field) => isSkinfoldValueValid(skinfoldValues[field]));

  const skinfoldPreviewQuery = useQuery({
    queryKey: ["onboarding-skinfold-preview", debouncedSkinfoldKey],
    queryFn: () =>
      previewSkinfoldBodyFat({
        formula: skinfoldProtocol,
        ...Object.fromEntries(
          requiredSkinfoldSites.map((field) => [field, parseDecimalInput(skinfoldValues[field])]),
        ),
      }),
    enabled: bodyFatMode === "SKINFOLD" && skinfoldComplete,
  });
  const skinfoldPreview = skinfoldPreviewQuery.data?.bodyFatPercent ?? null;

  function paceFloorKcal(): number {
    return Math.max(bmr, sex === "FEMALE" ? MIN_FLOOR_FEMALE_KCAL : MIN_FLOOR_MALE_KCAL);
  }

  function paceEffectiveMaxKg(g: "LOSE" | "GAIN"): number {
    const base = PACE_RANGE_METRIC[g].max;
    if (g !== "LOSE") return base;
    return Math.max(0, Math.min(base, weeklyChangeKg(Math.max(0, tdee - paceFloorKcal()))));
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

  function targetProjectionNode(): React.ReactNode {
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

  function summaryDailyGoalCaption(): string | null {
    if (!goal || goal === "MAINTAIN") {
      return t("onboarding.summary.dailyGoalEqualToGet", { get: t("dashboard.goalTrend.expenditureAbbrShort") });
    }
    const isSurplus = goal === "GAIN" || (goal === "RECOMP" && recompRateKgClamped > 0);
    const isDeficit = goal === "LOSE" || (goal === "RECOMP" && recompRateKgClamped < 0);
    if (!isSurplus && !isDeficit) {
      return t("onboarding.summary.dailyGoalEqualToGet", { get: t("dashboard.goalTrend.expenditureAbbrShort") });
    }
    const word = isSurplus ? t("onboarding.summary.surplusWord") : t("onboarding.summary.deficitWord");
    return word.charAt(0).toUpperCase() + word.slice(1);
  }

  function summaryRateLine(): string | null {
    if (!goal || goal === "MAINTAIN") return null;
    const kg = goal === "RECOMP" ? recompRateKgClamped : effectiveRateKg(goal);
    if (goal === "RECOMP" && kg === 0) return null;
    const display = isImperial ? kgToLb(Math.abs(kg)) : Math.abs(kg);
    const unit = isImperial ? t("onboarding.pace.unitLabelImperial") : t("onboarding.pace.unitLabelMetric");
    return `${display.toFixed(2).replace(".", ",")} ${unit}`;
  }

  function summaryTargetLine(): string {
    if (targetType === "WEIGHT") {
      const kg = parseDecimalInput(targetWeightInput);
      if (!Number.isFinite(kg)) return t("onboarding.summary.targetNone");
      const display = isImperial ? kgToLb(kg) : kg;
      const unit = isImperial ? t("onboarding.body.weightUnitImperial") : t("onboarding.body.weightUnit");
      return `${display.toFixed(1).replace(".", ",")} ${unit}`;
    }
    if (targetType === "BODY_FAT") {
      const pct = parseDecimalInput(targetBodyFatInput);
      if (!Number.isFinite(pct)) return t("onboarding.summary.targetNone");
      return `${pct.toFixed(1).replace(".", ",")}${t("onboarding.summary.targetBodyFatSuffix")}`;
    }
    if (targetType === "DURATION") {
      const duration =
        targetDurationMonths === 1
          ? t("onboarding.pace.durationMonthSingular")
          : t("onboarding.pace.durationMonthPlural", { months: targetDurationMonths });
      return t("onboarding.summary.targetDurationPrefix", { duration });
    }
    return t("onboarding.summary.targetNone");
  }

  function summaryStepsLine(): string {
    if (stepsGoal <= 0) return t("onboarding.summary.stepsLineOff");
    return t("onboarding.summary.stepsLine", { value: formatNumber(stepsGoal) });
  }

  function summaryWaterLine(): string {
    if (waterMlPerKg <= 0) return t("onboarding.summary.waterLineOff");
    const waterGoalMl = calculateWaterGoalMl(weightKg, waterMlPerKg);
    const display = isImperial ? `${formatFlOzValue(waterGoalMl)} fl oz` : `${formatLitersValue(waterGoalMl)} L`;
    return t("onboarding.summary.waterLine", { value: display });
  }

  const unitsMutation = useMutation({
    mutationFn: () => updatePreference({ measurementSystem }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
      goNext();
    },
  });

  const bodyMutation = useMutation({
    mutationFn: async () => {
      if (!sex) throw new Error("sex required");
      await savePersonalProfile({ sex });
      await savePhysicalProfile({ height: heightCm });
      const updatedCheckIn = await saveOnboardingCheckIn({ weight: weightKg });
      await updatePreference({ onboardingStep: "body" });
      return updatedCheckIn;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
      goNext();
    },
  });

  const bodyFatMutation = useMutation({
    mutationFn: async (opts: { skip?: boolean } = {}) => {
      if (opts.skip) {
        await saveOnboardingCheckIn({ weight: weightKg });
      } else if (bodyFatMode === "SKINFOLD" && skinfoldComplete) {
        const sitePayload = Object.fromEntries(
          requiredSkinfoldSites.map((field) => [field, parseDecimalInput(skinfoldValues[field])]),
        );
        await saveOnboardingCheckIn({
          weight: weightKg,
          bodyFatFormula: skinfoldProtocol,
          bodyFatMethod: "SKINFOLD_CALIPER",
          ...sitePayload,
        });
      } else if (bodyFatMode === "MANUAL" && bodyFatInput !== "") {
        await saveOnboardingCheckIn({
          weight: weightKg,
          bodyFatPercent: parseDecimalInput(bodyFatInput),
          bodyFatMethod: bodyFatMethod ?? "OTHER",
        });
      } else {
        await saveOnboardingCheckIn({ weight: weightKg });
      }
      await updatePreference({ onboardingStep: "bodyFat" });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
      goNext();
    },
  });

  function handleSkipBodyFat() {
    setBodyFatInput("");
    setBodyFatMethod(null);
    setBodyFatMode("MANUAL");
    setSkinfoldValues(EMPTY_SKINFOLD_VALUES);
    if (checkInQuery.data?.bodyFatPercent == null && checkInQuery.data?.bodyFatMethod == null) {
      goNext();
      return;
    }
    bodyFatMutation.mutate({ skip: true });
  }

  const daysMutation = useMutation({
    mutationFn: async () => {
      const activityLevel: ActivityLevel = deriveActivityLevel(exerciseDays, dailyRoutine ?? "SEATED");
      const updatedUser = await savePhysicalProfile({ activityLevel });
      await updatePreference({ onboardingStep: "days" });
      return updatedUser;
    },
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(ME_QUERY_KEY, updatedUser);
      goNext();
    },
  });

  const macrosMutation = useMutation({
    mutationFn: async () => {
      if (!goal) throw new Error("goal required");
      const fields = targetFieldsFor(targetType, targetWeightInput, targetBodyFatInput, targetDurationMonths, isImperial);
      await createUserGoal({ goal, calorieGoal, proteinGoal, carbGoal, fatGoal, ...fields });
      await updatePreference({ onboardingStep: "macros" });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["active-goal"] });
      goNext();
    },
  });

  const checkInMutation = useMutation({
    mutationFn: async () => {
      if (!checkInWeekday) throw new Error("missing fields");
      await updatePreference({
        checkInWeekday,
        waterMlPerKg,
        dailyStepsGoal: stepsGoal,
        onboardingStep: "checkIn",
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ["active-goal"] });
      router.replace("/onboarding/measurements");
    },
  });

  function mutationError(mutation: { error: unknown }) {
    return mutation.error instanceof ApiError ? mutation.error.message : t("onboarding.genericError");
  }

  // Each handler below skips the mutation entirely (just advancing instead)
  // when nothing on this screen actually differs from what the server
  // already has — the project-wide "no needless requests" rule. The
  // comparison baseline is always already-fetched data (user/preference/
  // checkInQuery/activeGoalQuery), never a second round-trip.
  function handleUnitsNext() {
    if (measurementSystem === (user?.preference?.measurementSystem ?? "METRIC")) {
      goNext();
      return;
    }
    unitsMutation.mutate();
  }

  function handleBodyNext() {
    const sexChanged = sex !== (user?.sex ?? null);
    const heightChanged = !numbersEqual(heightCm, user?.height ?? null);
    const weightChanged = !numbersEqual(weightKg, checkInQuery.data?.weight ?? null);
    if (!sexChanged && !heightChanged && !weightChanged) {
      goNext();
      return;
    }
    bodyMutation.mutate();
  }

  function handleBodyFatNext() {
    const effectivePercent =
      bodyFatMode === "MANUAL" ? (bodyFatInput !== "" ? parseDecimalInput(bodyFatInput) : null) : (skinfoldComplete ? skinfoldPreview : null);
    const effectiveMethod: BodyFatMethod | null =
      bodyFatMode === "MANUAL" ? bodyFatMethod : skinfoldComplete ? "SKINFOLD_CALIPER" : null;
    const percentChanged = !numbersEqual(effectivePercent, checkInQuery.data?.bodyFatPercent ?? null);
    const methodChanged = effectiveMethod !== (checkInQuery.data?.bodyFatMethod ?? null);
    if (!percentChanged && !methodChanged) {
      goNext();
      return;
    }
    bodyFatMutation.mutate({});
  }

  function handleDaysNext() {
    const activityLevel = deriveActivityLevel(exerciseDays, dailyRoutine ?? "SEATED");
    if (activityLevel === (user?.activityLevel ?? null)) {
      goNext();
      return;
    }
    daysMutation.mutate();
  }

  function isActiveGoalUnchanged(): boolean {
    const existing = activeGoalQuery.data;
    if (!existing || !goal) return false;
    const fields = targetFieldsFor(targetType, targetWeightInput, targetBodyFatInput, targetDurationMonths, isImperial);
    return (
      existing.goal === goal &&
      existing.calorieGoal === calorieGoal &&
      existing.proteinGoal === proteinGoal &&
      existing.carbGoal === carbGoal &&
      existing.fatGoal === fatGoal &&
      (existing.targetType ?? "NONE") === (fields.targetType ?? "NONE") &&
      numbersEqual(existing.targetWeightKg, fields.targetWeightKg ?? null) &&
      numbersEqual(existing.targetBodyFatPercent, fields.targetBodyFatPercent ?? null) &&
      (existing.targetDurationMonths ?? null) === (fields.targetDurationMonths ?? null)
    );
  }

  function handleMacrosNext() {
    if (isActiveGoalUnchanged()) {
      goNext();
      return;
    }
    macrosMutation.mutate();
  }

  function handleCheckInNext() {
    const pref = user?.preference;
    const weekdayChanged = checkInWeekday !== (pref?.checkInWeekday ?? null);
    const waterChanged = !numbersEqual(waterMlPerKg, pref?.waterMlPerKg ?? null);
    const stepsChanged = stepsGoal !== (pref?.dailyStepsGoal ?? null);
    if (!weekdayChanged && !waterChanged && !stepsChanged) {
      router.replace("/onboarding/measurements");
      return;
    }
    checkInMutation.mutate();
  }

  const userFirstName = user?.firstName ?? "";
  const editingFooter = isEditing
    ? { onBack: handleCancelEdit, backLabel: t("common.cancel"), nextLabel: t("common.save") }
    : {};

  if (screen === "units") {
    return (
      <OnboardingStep
        step={stepIndex}
        title={t("onboarding.units.title", { name: userFirstName })}
        subtitle={t("onboarding.units.subtitle")}
        onNext={handleUnitsNext}
        nextDisabled={unitsMutation.isPending}
      >
        <OptionGroup
          value={measurementSystem}
          onChange={setMeasurementSystem}
          options={MEASUREMENT_SYSTEM_OPTIONS.map<OptionItem<MeasurementSystem>>((option) => ({
            value: option.value,
            title: t(option.titleKey),
            description: t(option.descriptionKey),
          }))}
        />
      </OnboardingStep>
    );
  }

  if (screen === "body") {
    const heightValid = isHeightCmValid(heightCm);
    const weightValid = isWeightKgValid(weightKg);
    const heightTouched = isImperial ? heightFeetInput !== "" || heightInchesInput !== "" : heightInput !== "";
    const weightTouched = isImperial ? weightLbInput !== "" : weightInput !== "";

    return (
      <OnboardingStep
        step={stepIndex}
        title={t("onboarding.body.title")}
        subtitle={t("onboarding.body.subtitle")}
        onBack={goBack}
        onNext={handleBodyNext}
        nextDisabled={!sex || !heightValid || !weightValid || bodyMutation.isPending}
      >
        {bodyMutation.isError && (
          <AppText variant="bodySm" color="destructive">
            {mutationError(bodyMutation)}
          </AppText>
        )}
        <View className="gap-2">
          <View className="flex-row items-center gap-1.5">
            <AppText variant="label" color="mutedForeground">
              {t("onboarding.body.sexLabel")}
            </AppText>
            <InfoTip label={t("onboarding.body.sexInfoLabel")}>{t("onboarding.body.sexInfo")}</InfoTip>
          </View>
          <OptionGroup
            value={sex}
            onChange={setSex}
            options={SEX_OPTIONS.map<OptionItem<Sex>>((option) => ({
              value: option.value,
              title: t(option.titleKey),
            }))}
          />
        </View>
        {isImperial ? (
          <View className="flex-row gap-3">
            <View className="flex-1">
              <NumericInput
                label={t("onboarding.body.heightLabel")}
                value={heightFeetInput}
                onChange={setHeightFeetInput}
                unit={t("onboarding.body.heightFeetUnit")}
                placeholder={t("onboarding.body.heightPlaceholderFeet")}
                maxIntegerDigits={1}
              />
            </View>
            <View className="flex-1">
              <NumericInput
                label=" "
                value={heightInchesInput}
                onChange={setHeightInchesInput}
                unit={t("onboarding.body.heightInchesUnit")}
                placeholder={t("onboarding.body.heightPlaceholderInches")}
                decimals={2}
                maxIntegerDigits={2}
              />
            </View>
          </View>
        ) : (
          <NumericInput
            label={t("onboarding.body.heightLabel")}
            value={heightInput}
            onChange={setHeightInput}
            unit={t("onboarding.body.heightUnit")}
            placeholder={t("onboarding.body.heightPlaceholderMetric")}
            maxIntegerDigits={3}
          />
        )}
        {heightTouched && !heightValid && (
          <AppText variant="caption" color="destructive" style={{ textAlign: "center" }}>
            {t(isImperial ? "onboarding.body.heightErrorImperial" : "onboarding.body.heightErrorMetric")}
          </AppText>
        )}
        <NumericInput
          label={t("onboarding.body.weightLabel")}
          value={isImperial ? weightLbInput : weightInput}
          onChange={(text) => {
            if (isImperial) setWeightLbInput(text);
            else setWeightInput(text);
          }}
          unit={isImperial ? t("onboarding.body.weightUnitImperial") : t("onboarding.body.weightUnit")}
          placeholder={isImperial ? t("onboarding.body.weightPlaceholderImperial") : t("onboarding.body.weightPlaceholderMetric")}
          decimals={2}
          maxIntegerDigits={3}
          error={weightTouched && !weightValid ? t(isImperial ? "onboarding.body.weightErrorImperial" : "onboarding.body.weightErrorMetric") : undefined}
        />
      </OnboardingStep>
    );
  }

  if (screen === "bodyFat") {
    const bodyFatMethodMissing = bodyFatMode === "MANUAL" && bodyFatInput !== "" && !bodyFatMethod;
    const nextDisabled =
      bodyFatMutation.isPending || (bodyFatMode === "MANUAL" && (!isBodyFatValid(bodyFatInput) || bodyFatMethodMissing));

    return (
      <OnboardingStep
        step={stepIndex}
        title={t("onboarding.bodyFat.title")}
        subtitle={t("onboarding.bodyFat.subtitle")}
        onBack={goBack}
        onNext={handleBodyFatNext}
        nextDisabled={nextDisabled}
      >
        {bodyFatMutation.isError && (
          <AppText variant="bodySm" color="destructive">
            {mutationError(bodyFatMutation)}
          </AppText>
        )}

        <SegmentedControl
          value={bodyFatMode}
          onChange={setBodyFatMode}
          options={[
            { value: "MANUAL", label: t("onboarding.bodyFat.modeManual") },
            { value: "SKINFOLD", label: t("onboarding.bodyFat.modeSkinfold") },
          ]}
        />

        {bodyFatMode === "MANUAL" ? (
          <>
            <NumericInput
              label={t("onboarding.bodyFat.fieldLabel")}
              value={bodyFatInput}
              onChange={setBodyFatInput}
              unit={t("onboarding.bodyFat.fieldUnit")}
              placeholder={t("onboarding.bodyFat.fieldPlaceholder")}
              decimals={2}
              maxIntegerDigits={2}
              error={!isBodyFatValid(bodyFatInput) ? t("onboarding.bodyFat.fieldError") : undefined}
            />
            <SelectField
              label={t("onboarding.bodyFat.methodLabel")}
              value={bodyFatMethod}
              placeholder={t("common.selectPlaceholder")}
              options={BODY_FAT_METHOD_OPTIONS.map((option) => ({
                value: option.value,
                label: t(`onboarding.bodyFat.methodOptions.${option.value}`),
              }))}
              onSelect={setBodyFatMethod}
              fallbackValue="OTHER"
              error={bodyFatMethodMissing ? t("onboarding.bodyFat.methodHint") : undefined}
            />
          </>
        ) : (
          <>
            <SelectField
              label={t("onboarding.bodyFat.protocolLabel")}
              value={skinfoldProtocol}
              placeholder={t("common.selectPlaceholder")}
              options={SKINFOLD_PROTOCOL_OPTIONS.map((option) => ({
                value: option.value,
                label: t(option.value === "SKINFOLD_3_SITE" ? "onboarding.bodyFat.protocol3Site" : "onboarding.bodyFat.protocol7Site"),
              }))}
              onSelect={setSkinfoldProtocol}
              fallbackValue="SKINFOLD_3_SITE"
            />
            <View className="gap-1">
              {requiredSkinfoldSites.map((field) => (
                <NumericInputCompact
                  key={field}
                  label={t(`onboarding.bodyFat.siteLabels.${field}`)}
                  value={skinfoldValues[field]}
                  onChange={(next) => setSkinfoldValues((prev) => ({ ...prev, [field]: next }))}
                  unit={t("onboarding.bodyFat.siteUnit")}
                  placeholder={t("onboarding.bodyFat.sitePlaceholder")}
                  decimals={2}
                  maxIntegerDigits={2}
                />
              ))}
            </View>
            <View className="items-center gap-1 rounded-md bg-card p-3">
              <AppText variant="caption" color="mutedForeground">
                {skinfoldComplete
                  ? t(skinfoldProtocol === "SKINFOLD_3_SITE" ? "onboarding.bodyFat.protocolResultLabel3Site" : "onboarding.bodyFat.protocolResultLabel7Site")
                  : t("onboarding.bodyFat.resultCaption")}
              </AppText>
              {skinfoldComplete ? (
                <AppText variant="numberLg">
                  {skinfoldPreview != null ? `${skinfoldPreview.toFixed(1).replace(".", ",")}%` : t("onboarding.bodyFat.resultPending")}
                </AppText>
              ) : (
                <AppText variant="bodySm" color="mutedForeground" style={{ textAlign: "center" }}>
                  {t("onboarding.bodyFat.resultIncomplete")}
                </AppText>
              )}
            </View>
          </>
        )}

        <View className="gap-2 rounded-md bg-card p-3">
          <AppText variant="bodySm" color="mutedForeground">
            {t("onboarding.bodyFat.infoCard")}
          </AppText>
        </View>

        <Pressable onPress={handleSkipBodyFat} className="self-center">
          <AppText variant="bodySm" color="primary">
            {t("onboarding.bodyFat.skip")}
          </AppText>
        </Pressable>
      </OnboardingStep>
    );
  }

  if (screen === "routine") {
    return (
      <OnboardingStep
        step={stepIndex}
        title={t("onboarding.routine.title")}
        subtitle={t("onboarding.routine.subtitle")}
        onBack={goBack}
        onNext={goNext}
        nextDisabled={!dailyRoutine}
      >
        <OptionGroup
          value={dailyRoutine}
          onChange={setDailyRoutine}
          options={ROUTINE_OPTIONS.map<OptionItem<DailyRoutine>>((option) => ({
            value: option.value,
            title: t(option.titleKey),
            description: t(option.descriptionKey),
          }))}
        />
      </OnboardingStep>
    );
  }

  if (screen === "days") {
    return (
      <OnboardingStep
        step={stepIndex}
        title={t("onboarding.days.title")}
        subtitle={t("onboarding.days.subtitle")}
        onBack={goBack}
        onNext={handleDaysNext}
        nextDisabled={daysMutation.isPending}
      >
        {daysMutation.isError && (
          <AppText variant="bodySm" color="destructive">
            {mutationError(daysMutation)}
          </AppText>
        )}
        <Stepper
          value={exerciseDays}
          onChange={setExerciseDays}
          min={0}
          max={7}
          unitLabel={t(exerciseDays === 1 ? "onboarding.days.daySingular" : "onboarding.days.dayPlural")}
        />
        <View className="gap-2 rounded-md bg-card p-3">
          <AppText variant="bodySm" color="mutedForeground">
            {t("onboarding.days.infoCard")}
          </AppText>
        </View>
      </OnboardingStep>
    );
  }

  if (screen === "energy") {
    const hasBodyFatPercent = resolvedBodyFatPercent() != null;
    return (
      <OnboardingStep
        step={stepIndex}
        title={t("onboarding.expenditure.title", { name: userFirstName })}
        subtitle={t("onboarding.expenditure.subtitle")}
        onBack={goBack}
        onNext={goNext}
      >
        <View className="gap-4 rounded-md bg-card p-4">
          <View className="items-center gap-1">
            <View className="flex-row items-center gap-1">
              <AppText variant="label" color="mutedForeground">
                {t("dashboard.goalTrend.expenditureLabel")} {t("dashboard.goalTrend.expenditureAbbr")}
              </AppText>
              <InfoTip label={t("dashboard.goalTrend.expenditureInfo")}>
                {t("dashboard.goalTrend.expenditureInfo")}
              </InfoTip>
            </View>
            <AppText variant="numberDisplay">{formatNumber(tdee)}</AppText>
          </View>
          <View className="h-px bg-border" />
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-1">
              <AppText variant="bodyMd" color="mutedForeground">
                {t("dashboard.goalTrend.basalLabel")} {t("dashboard.goalTrend.basalAbbr")}
              </AppText>
              <InfoTip label={t("dashboard.goalTrend.basalInfo")}>{t("dashboard.goalTrend.basalInfo")}</InfoTip>
            </View>
            <AppText variant="bodyMd">{formatNumber(bmr)}</AppText>
          </View>
          <View className="flex-row items-center justify-between">
            <AppText variant="bodyMd" color="mutedForeground">
              {t("onboarding.expenditure.activityLabel")}
            </AppText>
            <AppText variant="bodyMd">{formatNumber(Math.max(0, tdee - bmr))}</AppText>
          </View>
        </View>

        <View className="gap-2 rounded-md bg-card p-3">
          <AppText variant="bodySm" color="mutedForeground">
            {t("onboarding.expenditure.infoCard")}
          </AppText>
        </View>

        <Disclosure label={t("onboarding.expenditure.howWeCalculate")}>
          <AppText variant="bodySm" color="mutedForeground">
            {t("onboarding.expenditure.basalIntro")}{" "}
            {t(hasBodyFatPercent ? "onboarding.expenditure.basalFormulaKatch" : "onboarding.expenditure.basalFormulaMifflin")}
          </AppText>
          <AppText variant="bodySm" color="mutedForeground">
            {t("onboarding.expenditure.activityTitle")}: {t("onboarding.expenditure.activityExplainer")}
          </AppText>
        </Disclosure>
      </OnboardingStep>
    );
  }

  if (screen === "objective") {
    const hasBodyFatPercent = resolvedBodyFatPercent() != null;
    const showRecompNote = checkInQuery.data !== undefined && !hasBodyFatPercent;

    return (
      <OnboardingStep
        step={stepIndex}
        title={t("onboarding.objective.title", { name: userFirstName })}
        onBack={isEditing ? handleCancelEdit : goBack}
        backLabel={isEditing ? t("common.cancel") : undefined}
        onNext={goNext}
        nextLabel={isEditing ? t("common.save") : undefined}
        nextDisabled={!goal}
      >
        <OptionGroup
          value={goal}
          onChange={setGoal}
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
      </OnboardingStep>
    );
  }

  if (screen === "pace") {
    if (!goal || goal === "MAINTAIN") {
      // Defensive: pace assumes a LOSE/GAIN/RECOMP goal is already set.
      // Should be unreachable once hydration above resolves, but bail to
      // objective instead of crashing if this ever renders first.
      setStepIndex(SCREEN_ORDER.indexOf("objective"));
      return null;
    }
    const isRecomp = goal === "RECOMP";
    const targetSection = (
      <View className="gap-3">
        <SelectField
          label={t("onboarding.pace.targetLabel")}
          value={targetType}
          placeholder={t("common.selectPlaceholder")}
          options={paceTargetOptions()}
          onSelect={setTargetType}
          fallbackValue="NONE"
        />
        {targetType === "WEIGHT" && (
          <NumericInput
            label={t("onboarding.pace.targetWeightLabel")}
            value={targetWeightInput}
            onChange={setTargetWeightInput}
            unit={isImperial ? t("onboarding.body.weightUnitImperial") : t("onboarding.body.weightUnit")}
            decimals={2}
            maxIntegerDigits={3}
            error={targetWeightError()}
          />
        )}
        {targetType === "BODY_FAT" && (
          <NumericInput
            label={t("onboarding.pace.targetBodyFatLabel")}
            value={targetBodyFatInput}
            onChange={setTargetBodyFatInput}
            unit={t("onboarding.bodyFat.fieldUnit")}
            decimals={2}
            maxIntegerDigits={2}
            error={targetBodyFatError()}
          />
        )}
        {targetType === "DURATION" && (
          <SelectField
            label={t("onboarding.pace.targetDurationLabel")}
            value={String(targetDurationMonths)}
            placeholder={t("common.selectPlaceholder")}
            options={DURATION_MONTH_OPTIONS.map((months) => ({
              value: String(months),
              label: months === 1 ? t("onboarding.pace.durationMonthSingular") : t("onboarding.pace.durationMonthPlural", { months }),
            }))}
            onSelect={(value) => setTargetDurationMonths(Number(value))}
            fallbackValue="3"
          />
        )}
        {targetProjectionNode()}
      </View>
    );

    const unitLabel = isImperial ? t("onboarding.pace.unitLabelImperial") : t("onboarding.pace.unitLabelMetric");
    const rateDigits = isImperial ? 1 : 2;

    if (isRecomp) {
      const min = recompEffectiveMinKg();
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
        <OnboardingStep
          step={stepIndex}
          title={t("onboarding.pace.title")}
          subtitle={t("onboarding.pace.subtitleRecomp")}
          {...editingFooter}
          onBack={isEditing ? handleCancelEdit : goBack}
          onNext={goNext}
        >
          <View className="items-center gap-3">
            <View className="flex-row items-baseline gap-1">
              <AppText variant="numberDisplay">{headlineText}</AppText>
              <AppText variant="label" color="mutedForeground" style={{ fontFamily: fontFamily.bold }}>
                {unitLabel}
              </AppText>
            </View>
            <IntensitySlider
              value={displayValue}
              onChange={(next) => setRecompRateKg(isImperial ? next * 0.45359237 : next)}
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
          </View>

          {targetSection}
        </OnboardingStep>
      );
    }

    const g = goal as "LOSE" | "GAIN";
    const paceRangeMetric = PACE_RANGE_METRIC[g];
    const effectiveMaxKg = paceEffectiveMaxKg(g);
    const rateKgClamped = effectiveRateKg(g);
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
      <OnboardingStep
        step={stepIndex}
        title={t("onboarding.pace.title")}
        subtitle={t(g === "LOSE" ? "onboarding.pace.subtitleLose" : "onboarding.pace.subtitleGain")}
        {...editingFooter}
        onBack={isEditing ? handleCancelEdit : goBack}
        onNext={goNext}
      >
        <View className="items-center gap-3">
          <View className="flex-row items-baseline gap-1">
            <AppText variant="numberDisplay">{headlineText}</AppText>
            <AppText variant="label" color="mutedForeground" style={{ fontFamily: fontFamily.bold }}>
              {unitLabel}
            </AppText>
          </View>
          <IntensitySlider
            value={displayValue}
            onChange={(next) => setRateKg(isImperial ? next * 0.45359237 : next)}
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
        </View>

        {targetSection}
      </OnboardingStep>
    );
  }

  if (screen === "macros") {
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
    const suggestionApplied = isMacroSuggestionApplied();

    return (
      <OnboardingStep
        step={stepIndex}
        title={t("onboarding.macros.title")}
        subtitle={t("onboarding.macros.subtitle")}
        {...editingFooter}
        onBack={isEditing ? handleCancelEdit : goBack}
        onNext={handleMacrosNext}
        nextDisabled={macrosMutation.isPending}
      >
        {macrosMutation.isError && (
          <AppText variant="bodySm" color="destructive">
            {mutationError(macrosMutation)}
          </AppText>
        )}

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
              <Pressable onPress={applyMacroSuggestion}>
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
            onChange={setProteinPerKg}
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
          <IntensitySlider value={currentFat} onChange={setFatPerKg} min={FAT_PER_KG_RANGE.min} max={fatMax} step={FAT_PER_KG_RANGE.step} />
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
      </OnboardingStep>
    );
  }

  if (screen === "goals") {
    const stepsTrackingEnabled = stepsGoal > 0;
    const waterTrackingEnabled = waterMlPerKg > 0;
    const stepsKm = (stepsGoal * 0.415 * heightCm) / 100000;
    const waterMinLiters = (weightKg * WHO_WATER_ML_PER_KG_MIN) / 1000;
    const waterMaxLiters = (weightKg * 40) / 1000;
    const waterLiters = (weightKg * waterMlPerKg) / 1000;
    const waterFlOz = (waterLiters * 1000) / ML_PER_FL_OZ;

    return (
      <OnboardingStep
        step={stepIndex}
        title={t("onboarding.goals.title")}
        subtitle={t("onboarding.goals.subtitle")}
        {...editingFooter}
        onBack={isEditing ? handleCancelEdit : goBack}
        onNext={goNext}
      >
        <View className="gap-2">
          <AppText variant="label" color="mutedForeground" style={{ textAlign: "center" }}>
            {t("onboarding.goals.stepsLabel")}
          </AppText>
          {stepsTrackingEnabled ? (
            <>
              <Stepper
                compact
                value={stepsGoal}
                onChange={setStepsGoal}
                min={STEPS_GOAL_RANGE.min}
                max={STEPS_GOAL_RANGE.max}
                step={STEPS_GOAL_RANGE.step}
                formatValue={(value) => formatNumber(value)}
              />
              <AppText variant="caption" color="mutedForeground" style={{ textAlign: "center" }}>
                {t("onboarding.goals.stepsDistance", {
                  distance: isImperial ? `${(stepsKm * 0.621371).toFixed(1)} mi` : `${stepsKm.toFixed(1)} km`,
                })}
              </AppText>
              <Pressable onPress={() => setStepsGoal(0)} className="self-center">
                <AppText variant="bodySm" color="mutedForeground">
                  {t("onboarding.goals.stepsStopTracking")}
                </AppText>
              </Pressable>
            </>
          ) : (
            <View className="flex-row items-center justify-between rounded-md bg-card p-3">
              <AppText variant="bodySm" color="mutedForeground">
                {t("onboarding.goals.stepsNotTracking")}
              </AppText>
              <Button
                label={t("onboarding.goals.activate")}
                variant="secondary"
                size="sm"
                onPress={() => setStepsGoal(STEPS_GOAL_RANGE.initial)}
              />
            </View>
          )}
        </View>

        {stepsTrackingEnabled && steps.status === "undetermined" && (
          <View className="gap-2 rounded-md bg-card p-3">
            <AppText variant="bodySm" color="mutedForeground">
              {t("steps.permissionDescription")}
            </AppText>
            <Button label={t("steps.allowButton")} variant="secondary" onPress={steps.requestPermission} />
          </View>
        )}

        <View className="gap-2">
          <AppText variant="label" color="mutedForeground" style={{ textAlign: "center" }}>
            {t("onboarding.goals.waterLabel")}
          </AppText>
          {waterTrackingEnabled ? (
            <>
              <Stepper
                compact
                value={isImperial ? Math.round(waterFlOz / WATER_FL_OZ_STEP) * WATER_FL_OZ_STEP : Math.round(waterLiters * 10) / 10}
                onChange={(next) => (isImperial ? setWaterFlOz(next) : setWaterLiters(next))}
                min={isImperial ? WATER_FL_OZ_RANGE.min : WATER_LITERS_RANGE.min}
                max={isImperial ? WATER_FL_OZ_RANGE.max : WATER_LITERS_RANGE.max}
                step={isImperial ? WATER_FL_OZ_STEP : WATER_LITERS_RANGE.step}
                formatValue={(value) => (isImperial ? `${value} fl oz` : `${value.toFixed(1).replace(".", ",")} L`)}
              />
              <AppText variant="caption" color="mutedForeground" style={{ textAlign: "center" }}>
                {t("onboarding.goals.waterRangeNote", {
                  min: waterMinLiters.toFixed(1).replace(".", ","),
                  max: waterMaxLiters.toFixed(1).replace(".", ","),
                })}
              </AppText>
              <AppText variant="caption" color="mutedForeground" style={{ textAlign: "center" }}>
                {t("onboarding.goals.waterFriendNote")}
              </AppText>
              <Pressable onPress={() => setWaterMlPerKg(0)} className="self-center">
                <AppText variant="bodySm" color="mutedForeground">
                  {t("onboarding.goals.waterStopTracking")}
                </AppText>
              </Pressable>
            </>
          ) : (
            <View className="flex-row items-center justify-between rounded-md bg-card p-3">
              <AppText variant="bodySm" color="mutedForeground">
                {t("onboarding.goals.waterNotTracking")}
              </AppText>
              <Button
                label={t("onboarding.goals.activate")}
                variant="secondary"
                size="sm"
                onPress={() => setWaterMlPerKg(DEFAULT_WATER_ML_PER_KG)}
              />
            </View>
          )}
        </View>
      </OnboardingStep>
    );
  }

  if (screen === "summary") {
    return (
      <OnboardingStep
        step={stepIndex}
        title={t("onboarding.summary.title", { name: userFirstName })}
        subtitle={t("onboarding.summary.subtitle")}
        onBack={goBack}
        onNext={goNext}
      >
        <SummaryCard label={t("onboarding.summary.dailyGoalCard")} editLabel={t("common.edit")} onEdit={() => startEdit(goal === "MAINTAIN" ? "objective" : "pace")}>
          <AppText variant="numberLg">{formatNumber(calorieGoal)}</AppText>
          {summaryDailyGoalCaption() && (
            <AppText variant="bodySm" color="mutedForeground">
              {summaryDailyGoalCaption()}
            </AppText>
          )}
        </SummaryCard>

        <SummaryCard label={t("onboarding.summary.macrosCard")} editLabel={t("common.edit")} onEdit={() => startEdit("macros")}>
          <View className="flex-row items-center gap-4">
            <View className="flex-row items-center gap-1">
              <MacroDot macro="protein" />
              <AppText variant="bodyMd">{proteinGoal}g</AppText>
            </View>
            <View className="flex-row items-center gap-1">
              <MacroDot macro="carbs" />
              <AppText variant="bodyMd">{carbGoal}g</AppText>
            </View>
            <View className="flex-row items-center gap-1">
              <MacroDot macro="fat" />
              <AppText variant="bodyMd">{fatGoal}g</AppText>
            </View>
          </View>
        </SummaryCard>

        <SummaryCard label={t("onboarding.summary.objectiveCard")} editLabel={t("common.edit")} onEdit={() => startEdit("objective")}>
          <View className="flex-row items-center justify-between">
            <AppText variant="bodySm" color="mutedForeground">
              {t("onboarding.summary.objectiveRow")}
            </AppText>
            <AppText variant="bodyMd">{goal ? t(`onboarding.objective.goalNames.${goal}`) : ""}</AppText>
          </View>
          {summaryRateLine() && (
            <View className="flex-row items-center justify-between">
              <AppText variant="bodySm" color="mutedForeground">
                {t("onboarding.summary.rateRow")}
              </AppText>
              <AppText variant="bodyMd">{summaryRateLine()}</AppText>
            </View>
          )}
          {goal && goal !== "MAINTAIN" && (
            <View className="flex-row items-center justify-between">
              <AppText variant="bodySm" color="mutedForeground">
                {t("onboarding.summary.targetRow")}
              </AppText>
              <AppText variant="bodyMd">{summaryTargetLine()}</AppText>
            </View>
          )}
        </SummaryCard>

        <SummaryCard label={t("onboarding.summary.dayToDayCard")} editLabel={t("common.edit")} onEdit={() => startEdit("goals")}>
          <AppText variant="bodyMd">{summaryStepsLine()}</AppText>
          <AppText variant="bodyMd">{summaryWaterLine()}</AppText>
        </SummaryCard>

        <AppText variant="caption" color="mutedForeground">
          {t("onboarding.summary.infoCard")}
        </AppText>
      </OnboardingStep>
    );
  }

  const firstCheckInDate = checkInWeekday
    ? (() => {
        const today = new Date();
        const days = daysUntilWeekdayFrom(today, checkInWeekday);
        return addDays(today, days === 0 ? 7 : days);
      })()
    : null;

  return (
    <OnboardingStep
      step={stepIndex}
      title={t("onboarding.checkIn.title")}
      subtitle={t("onboarding.checkIn.subtitle")}
      onBack={goBack}
      onNext={handleCheckInNext}
      nextLabel={checkInMutation.isPending ? t("onboarding.checkIn.saving") : t("onboarding.checkIn.startButton")}
      nextDisabled={!checkInWeekday || checkInMutation.isPending}
    >
      {checkInMutation.isError && (
        <AppText variant="bodySm" color="destructive">
          {mutationError(checkInMutation)}
        </AppText>
      )}

      <View className="gap-1.5">
        <AppText variant="label" color="mutedForeground">
          {t("onboarding.checkIn.weekdayLabel")}
        </AppText>
        <Pressable
          onPress={() => setWeekdaySheetOpen(true)}
          className="flex-row items-center justify-between rounded-md border border-input px-3 py-2.5"
        >
          <AppText variant="bodyMd">{checkInWeekday ? t(`dayOfWeek.${checkInWeekday}`) : t("common.selectPlaceholder")}</AppText>
          <ChevronDown size={18} color={colors.mutedForeground} />
        </Pressable>
      </View>

      {firstCheckInDate && (
        <View className="flex-row items-center gap-3 rounded-md bg-card p-3">
          <View className="size-10 items-center justify-center rounded-md bg-muted">
            <ChevronDown size={18} color={colors.mutedForeground} />
          </View>
          <View className="flex-1 gap-0.5">
            <AppText variant="caption" color="mutedForeground">
              {t("onboarding.checkIn.firstCheckInLabel")}
            </AppText>
            <AppText variant="bodyMd" style={{ fontFamily: fontFamily.bold }}>
              {formatFullDayDate(firstCheckInDate, locale)}
            </AppText>
          </View>
        </View>
      )}

      <View className="gap-2 rounded-md bg-card p-3">
        <AppText variant="bodySm" color="mutedForeground">
          {t("onboarding.checkIn.tip")}
        </AppText>
      </View>

      <OptionListSheet
        open={weekdaySheetOpen}
        onOpenChange={setWeekdaySheetOpen}
        options={DAY_OF_WEEK_OPTIONS.map((option) => ({ value: option.value, label: t(`dayOfWeek.${option.value}`) }))}
        value={checkInWeekday ?? "MONDAY"}
        onSelect={setCheckInWeekday}
      />

      <AppText variant="caption" color="mutedForeground" style={{ textAlign: "center" }}>
        {t("onboarding.checkIn.footerNote")}
      </AppText>
    </OnboardingStep>
  );
}

function targetFieldsFor(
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
