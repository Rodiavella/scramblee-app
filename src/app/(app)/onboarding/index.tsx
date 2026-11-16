import { useState } from "react";
import { router } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { IntensitySlider } from "@/components/ui/IntensitySlider";
import { OptionListSheet } from "@/components/ui/OptionListSheet";
import { TextField } from "@/components/ui/TextField";
import { OnboardingStep } from "@/components/onboarding/OnboardingStep";
import { OptionGroup, type OptionItem } from "@/components/onboarding/OptionCard";
import { Stepper } from "@/components/onboarding/Stepper";
import { getLatestCheckIn, saveOnboardingCheckIn } from "@/api/checkIns";
import { ApiError } from "@/api/client";
import { createUserGoal } from "@/api/userGoals";
import { savePersonalProfile, savePhysicalProfile, updatePreference } from "@/api/users";
import { ME_QUERY_KEY, useAuth } from "@/auth/AuthContext";
import { useLocale } from "@/i18n";
import type { TranslationKey } from "@/i18n/translate";
import { deriveActivityLevel, DAILY_ROUTINE_OPTIONS, type DailyRoutine } from "@/lib/activity-level";
import { DECIMAL_SEPARATOR, parseDecimalInput, sanitizeDecimalInput } from "@/lib/decimal-input";
import { formatNumber } from "@/lib/format-number";
import {
  calculateCalorieGoal,
  calculateMacroGoals,
  clamp,
  dailyDeltaFromWeeklyKg,
  DELTA_RANGE,
  weeklyChangeKg,
} from "@/lib/goal-calculator";
import {
  CARB_MIN_G,
  FAT_PER_KG_RANGE,
  GOAL_OPTIONS,
  MACRO_SUGGESTIONS,
  PROTEIN_PER_KG_RANGE,
} from "@/lib/schemas/goal";
import { calculateWaterGoalMl, formatFlOzValue, formatLitersValue, WHO_WATER_ML_PER_KG_MIN } from "@/lib/hydration";
import {
  feetInchesToCm,
  flOzPerLbToMlPerKg,
  gPerKgToGPerLb,
  kgToLb,
  lbToKg,
  mlPerKgToFlOzPerLb,
} from "@/lib/units";
import { DAY_OF_WEEK_OPTIONS } from "@/lib/workout-constants";
import { useSteps } from "@/steps/StepsProvider";
import { colors } from "@/theme/colors";
import type { Goal } from "@/types/goal";
import type { ActivityLevel, MeasurementFrequency, MeasurementSystem, Sex, Weekday } from "@/types/user";

const MIN_FLOOR_FEMALE_KCAL = 1200;
const MIN_FLOOR_MALE_KCAL = 1500;
const PACE_MAX_KG = weeklyChangeKg(DELTA_RANGE.max);
const DEFAULT_WATER_ML_PER_KG = WHO_WATER_ML_PER_KG_MIN;
const DEFAULT_STEPS_GOAL = 8000;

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

const MEASUREMENT_SYSTEM_OPTIONS: { value: MeasurementSystem; titleKey: TranslationKey }[] = [
  { value: "METRIC", titleKey: "settings.measurementSystem.metric" },
  { value: "IMPERIAL", titleKey: "settings.measurementSystem.imperial" },
];

const SEX_OPTIONS: { value: Sex; titleKey: TranslationKey }[] = [
  { value: "MALE", titleKey: "onboarding.body.sexMale" },
  { value: "FEMALE", titleKey: "onboarding.body.sexFemale" },
];

const ROUTINE_OPTIONS: { value: DailyRoutine; titleKey: TranslationKey }[] = DAILY_ROUTINE_OPTIONS.map(
  (option) => ({
    value: option.value,
    titleKey: (option.value === "SEATED"
      ? "onboarding.routine.sitting"
      : option.value === "STANDING"
        ? "onboarding.routine.standing"
        : "onboarding.routine.physical") as TranslationKey,
  }),
);

const MEASUREMENT_FREQUENCY_OPTIONS: { value: MeasurementFrequency }[] = [
  { value: "EVERY_CHECKIN" },
  { value: "EVERY_15_DAYS" },
  { value: "MONTHLY" },
  { value: "NEVER" },
];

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

function isWaterMlPerKgValid(mlPerKg: number): boolean {
  return Number.isFinite(mlPerKg) && mlPerKg > 0 && mlPerKg <= 200;
}

/**
 * Mobile port of fitmate-frontend's ProfileWizard (components/onboarding/
 * profile-wizard.tsx), reduced from 12 screens to 11: body, bodyFat,
 * routine, days, energy, objective, pace, macros, goals, summary,
 * checkIn. Deliberate scope cuts vs. the web (documented in the commit
 * message): metric units only, manual body-fat % only (no skinfold
 * calculator), no pace "target" sub-flow (target weight/body-fat%/
 * duration + projection card), summary is read-only (no edit-by-card —
 * changes happen via Back), and full i18n everywhere (the web mixes
 * hardcoded PT with real i18n only on a few screens).
 *
 * Resume: only screens that persist something of their own write an
 * `onboardingStep` checkpoint (body, bodyFat, days, macros, checkIn) —
 * routine/energy/objective/pace/goals/summary are pure UI with nothing to
 * lose if the app is killed mid-screen, so re-doing one screen on resume
 * is an acceptable simplification instead of a client-side draft.
 */
export default function OnboardingScreen() {
  const auth = useAuth();
  const user = auth.user;
  const { t } = useLocale();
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
  const [bodyFatInput, setBodyFatInput] = useState("");
  const [dailyRoutine, setDailyRoutine] = useState<DailyRoutine | null>(null);
  const [exerciseDays, setExerciseDays] = useState(0);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [paceWeeklyKg, setPaceWeeklyKg] = useState(0);
  const [proteinPerKg, setProteinPerKg] = useState<number | null>(null);
  const [fatPerKg, setFatPerKg] = useState<number | null>(null);
  const [waterMlPerKgInput, setWaterMlPerKgInput] = useState(String(DEFAULT_WATER_ML_PER_KG));
  const [waterFlOzPerLbInput, setWaterFlOzPerLbInput] = useState(
    String(mlPerKgToFlOzPerLb(DEFAULT_WATER_ML_PER_KG)).replace(".", ","),
  );
  const [stepsGoal, setStepsGoal] = useState(DEFAULT_STEPS_GOAL);
  const [checkInWeekday, setCheckInWeekday] = useState<Weekday | null>(null);
  const [measurementFrequency, setMeasurementFrequency] = useState<MeasurementFrequency | null>(null);
  const [weekdaySheetOpen, setWeekdaySheetOpen] = useState(false);
  const [frequencySheetOpen, setFrequencySheetOpen] = useState(false);

  const checkInQuery = useQuery({
    queryKey: ["onboarding-latest-check-in"],
    queryFn: getLatestCheckIn,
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
  if (goal && proteinPerKg === null) setProteinPerKg(MACRO_SUGGESTIONS[goal].protein);
  if (goal && fatPerKg === null) setFatPerKg(MACRO_SUGGESTIONS[goal].fat);

  const screen = SCREEN_ORDER[stepIndex];

  function goNext() {
    let nextIndex = stepIndex + 1;
    if (screen === "objective" && goal === "MAINTAIN") nextIndex = SCREEN_ORDER.indexOf("macros");
    setStepIndex(Math.min(nextIndex, SCREEN_ORDER.length - 1));
  }

  function goBack() {
    let prevIndex = stepIndex - 1;
    if (screen === "macros" && goal === "MAINTAIN") prevIndex = SCREEN_ORDER.indexOf("objective");
    setStepIndex(Math.max(prevIndex, 0));
  }

  function computeDeltaMagnitude(): number {
    if (!goal || goal === "MAINTAIN") return 0;
    if (goal === "RECOMP") return -dailyDeltaFromWeeklyKg(paceWeeklyKg);
    return dailyDeltaFromWeeklyKg(Math.abs(paceWeeklyKg));
  }

  const isImperial = measurementSystem === "IMPERIAL";
  const weightKg = isImperial
    ? weightLbInput !== ""
      ? lbToKg(parseDecimalInput(weightLbInput))
      : (user?.weight ?? 70)
    : weightInput !== ""
      ? parseDecimalInput(weightInput)
      : (user?.weight ?? 70);
  const heightCm = isImperial
    ? feetInchesToCm(Number(heightFeetInput) || 0, parseDecimalInput(heightInchesInput) || 0)
    : Number(heightInput);
  const waterMlPerKgValue = isImperial
    ? flOzPerLbToMlPerKg(parseDecimalInput(waterFlOzPerLbInput))
    : parseDecimalInput(waterMlPerKgInput);

  function perKgText(amountPerKg: number): string {
    return isImperial
      ? t("onboarding.macros.perKgImperial", { amount: gPerKgToGPerLb(amountPerKg).toFixed(1).replace(".", ",") })
      : t("onboarding.macros.perKg", { amount: amountPerKg.toFixed(1).replace(".", ",") });
  }
  const tdee = user?.tdee ?? 0;
  const bmr = user?.basalMetabolicRate ?? 0;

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
    mutationFn: async () => {
      if (bodyFatInput !== "") {
        await saveOnboardingCheckIn({
          weight: weightKg,
          bodyFatPercent: parseDecimalInput(bodyFatInput),
          bodyFatMethod: "OTHER",
        });
      }
      await updatePreference({ onboardingStep: "bodyFat" });
    },
    onSuccess: goNext,
  });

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
      const deltaMagnitude = computeDeltaMagnitude();
      const calorieGoal = calculateCalorieGoal(goal, tdee, deltaMagnitude);
      const { proteinGoal, carbGoal, fatGoal } = calculateMacroGoals(
        calorieGoal,
        weightKg,
        proteinPerKg ?? MACRO_SUGGESTIONS[goal].protein,
        fatPerKg ?? MACRO_SUGGESTIONS[goal].fat,
      );
      await createUserGoal({ goal, calorieGoal, proteinGoal, carbGoal, fatGoal });
      await updatePreference({ onboardingStep: "macros" });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["active-goal"] });
      goNext();
    },
  });

  const checkInMutation = useMutation({
    mutationFn: async () => {
      if (!checkInWeekday || !measurementFrequency) throw new Error("missing fields");
      await updatePreference({
        checkInWeekday,
        measurementFrequency,
        waterMlPerKg: waterMlPerKgValue,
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

  const userFirstName = user?.firstName ?? "";

  if (screen === "units") {
    return (
      <OnboardingStep
        step={stepIndex}
        title={t("onboarding.units.title", { name: userFirstName })}
        subtitle={t("onboarding.units.subtitle")}
        onNext={() => unitsMutation.mutate()}
        nextDisabled={unitsMutation.isPending}
      >
        <OptionGroup
          value={measurementSystem}
          onChange={setMeasurementSystem}
          options={MEASUREMENT_SYSTEM_OPTIONS.map<OptionItem<MeasurementSystem>>((option) => ({
            value: option.value,
            title: t(option.titleKey),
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
        onNext={() => bodyMutation.mutate()}
        nextDisabled={!sex || !heightValid || !weightValid || bodyMutation.isPending}
      >
        {bodyMutation.isError && (
          <AppText variant="bodySm" color="destructive">
            {mutationError(bodyMutation)}
          </AppText>
        )}
        <View className="gap-2">
          <AppText variant="label" color="mutedForeground">
            {t("onboarding.body.sexLabel")}
          </AppText>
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
              <TextField
                label={t("onboarding.body.heightFeetLabel")}
                keyboardType="number-pad"
                value={heightFeetInput}
                onChangeText={setHeightFeetInput}
                invalid={heightTouched && !heightValid}
              />
            </View>
            <View className="flex-1">
              <TextField
                label={t("onboarding.body.heightInchesLabel")}
                keyboardType="decimal-pad"
                value={heightInchesInput}
                onChangeText={(text) => {
                  const next = sanitizeDecimalInput(text, DECIMAL_SEPARATOR);
                  if (next !== null) setHeightInchesInput(next);
                }}
                invalid={heightTouched && !heightValid}
              />
            </View>
          </View>
        ) : (
          <TextField
            label={t("onboarding.body.heightLabel")}
            keyboardType="number-pad"
            value={heightInput}
            onChangeText={setHeightInput}
            invalid={heightTouched && !heightValid}
          />
        )}
        <TextField
          label={t(isImperial ? "onboarding.body.weightLabelImperial" : "onboarding.body.weightLabel")}
          keyboardType="decimal-pad"
          value={isImperial ? weightLbInput : weightInput}
          onChangeText={(text) => {
            const next = sanitizeDecimalInput(text, DECIMAL_SEPARATOR);
            if (next === null) return;
            if (isImperial) setWeightLbInput(next);
            else setWeightInput(next);
          }}
          invalid={weightTouched && !weightValid}
        />
      </OnboardingStep>
    );
  }

  if (screen === "bodyFat") {
    return (
      <OnboardingStep
        step={stepIndex}
        title={t("onboarding.bodyFat.title")}
        subtitle={t("onboarding.bodyFat.subtitle")}
        onBack={goBack}
        onNext={() => bodyFatMutation.mutate()}
        nextDisabled={!isBodyFatValid(bodyFatInput) || bodyFatMutation.isPending}
      >
        {bodyFatMutation.isError && (
          <AppText variant="bodySm" color="destructive">
            {mutationError(bodyFatMutation)}
          </AppText>
        )}
        <TextField
          label={t("onboarding.bodyFat.fieldLabel")}
          keyboardType="decimal-pad"
          value={bodyFatInput}
          onChangeText={(text) => {
            const next = sanitizeDecimalInput(text, DECIMAL_SEPARATOR);
            if (next !== null) setBodyFatInput(next);
          }}
          invalid={!isBodyFatValid(bodyFatInput)}
        />
        <Pressable onPress={() => setBodyFatInput("")}>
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
        onNext={() => daysMutation.mutate()}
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
      </OnboardingStep>
    );
  }

  if (screen === "energy") {
    return (
      <OnboardingStep
        step={stepIndex}
        title={t("onboarding.expenditure.title", { name: userFirstName })}
        subtitle={t("onboarding.expenditure.subtitle")}
        onBack={goBack}
        onNext={goNext}
      >
        <View className="gap-1">
          <AppText variant="label" color="mutedForeground">
            {t("onboarding.expenditure.bmrLabel")}
          </AppText>
          <AppText variant="numberLg">{formatNumber(bmr)}</AppText>
          <AppText variant="caption" color="mutedForeground">
            {t("onboarding.expenditure.bmrExplainer")}
          </AppText>
        </View>
        <View className="gap-1">
          <AppText variant="label" color="mutedForeground">
            {t("onboarding.expenditure.tdeeLabel")}
          </AppText>
          <AppText variant="numberLg">{formatNumber(Math.max(0, tdee - bmr))}</AppText>
          <AppText variant="caption" color="mutedForeground">
            {t("onboarding.expenditure.tdeeExplainer")}
          </AppText>
        </View>
      </OnboardingStep>
    );
  }

  if (screen === "objective") {
    return (
      <OnboardingStep
        step={stepIndex}
        title={t("onboarding.objective.title", { name: userFirstName })}
        onBack={goBack}
        onNext={goNext}
        nextDisabled={!goal}
      >
        <OptionGroup
          value={goal}
          onChange={setGoal}
          options={GOAL_OPTIONS.map<OptionItem<Goal>>((option) => ({
            value: option.value,
            title: t(`dashboard.goal.types.${option.value}`),
            description: t(`onboarding.objective.goalDescriptions.${option.value}`),
          }))}
        />
      </OnboardingStep>
    );
  }

  if (screen === "pace") {
    const isRecomp = goal === "RECOMP";
    const floor = Math.max(bmr, sex === "FEMALE" ? MIN_FLOOR_FEMALE_KCAL : MIN_FLOOR_MALE_KCAL);
    const effectiveMaxKg =
      goal === "LOSE" ? Math.max(0, Math.min(PACE_MAX_KG, weeklyChangeKg(Math.max(0, tdee - floor)))) : PACE_MAX_KG;
    const min = isRecomp ? -0.25 : 0;
    const max = isRecomp ? 0.25 : effectiveMaxKg;
    const dailyDeltaKcal = Math.round(dailyDeltaFromWeeklyKg(Math.abs(paceWeeklyKg)));
    const lineKey: TranslationKey = isRecomp
      ? paceWeeklyKg > 0
        ? "onboarding.pace.surplusLine"
        : paceWeeklyKg < 0
          ? "onboarding.pace.deficitLine"
          : "onboarding.pace.maintenanceLine"
      : goal === "GAIN"
        ? "onboarding.pace.surplusLine"
        : "onboarding.pace.deficitLine";

    return (
      <OnboardingStep
        step={stepIndex}
        title={t("onboarding.pace.title")}
        subtitle={t(isRecomp ? "onboarding.pace.recompSubtitle" : "onboarding.pace.subtitle")}
        onBack={goBack}
        onNext={goNext}
      >
        <View className="gap-1">
          <AppText variant="numberLg">{t(lineKey, { amount: formatNumber(dailyDeltaKcal) })}</AppText>
          <AppText variant="caption" color="mutedForeground">
            {isImperial
              ? t("onboarding.pace.weeklyRateImperial", {
                  amount: kgToLb(paceWeeklyKg).toFixed(1).replace(".", ","),
                })
              : t("onboarding.pace.weeklyRate", { amount: paceWeeklyKg.toFixed(2).replace(".", ",") })}
          </AppText>
        </View>
        <IntensitySlider value={paceWeeklyKg} onChange={setPaceWeeklyKg} min={min} max={max} step={0.05} />
      </OnboardingStep>
    );
  }

  if (screen === "macros") {
    const currentProtein = proteinPerKg ?? MACRO_SUGGESTIONS[goal ?? "MAINTAIN"].protein;
    const currentFat = fatPerKg ?? MACRO_SUGGESTIONS[goal ?? "MAINTAIN"].fat;
    const deltaMagnitude = computeDeltaMagnitude();
    const calorieGoal = goal ? calculateCalorieGoal(goal, tdee, deltaMagnitude) : tdee;

    const fatKcal = weightKg * currentFat * 9;
    const proteinMaxKcal = Math.max(0, calorieGoal - CARB_MIN_G * 4 - fatKcal);
    const proteinMax = clamp(proteinMaxKcal / 4 / weightKg, PROTEIN_PER_KG_RANGE.min, PROTEIN_PER_KG_RANGE.max);

    const proteinKcal = weightKg * currentProtein * 4;
    const fatMaxKcal = Math.max(0, calorieGoal - CARB_MIN_G * 4 - proteinKcal);
    const fatMax = clamp(fatMaxKcal / 9 / weightKg, FAT_PER_KG_RANGE.min, FAT_PER_KG_RANGE.max);

    const { proteinGoal, carbGoal, fatGoal } = calculateMacroGoals(calorieGoal, weightKg, currentProtein, currentFat);

    return (
      <OnboardingStep
        step={stepIndex}
        title={t("onboarding.macros.title")}
        onBack={goBack}
        onNext={() => macrosMutation.mutate()}
        nextDisabled={macrosMutation.isPending}
      >
        {macrosMutation.isError && (
          <AppText variant="bodySm" color="destructive">
            {mutationError(macrosMutation)}
          </AppText>
        )}

        <View className="gap-1">
          <AppText variant="label" color="macroProtein">
            {t("onboarding.macros.proteinLabel")} · {perKgText(currentProtein)}
          </AppText>
          <IntensitySlider
            value={currentProtein}
            onChange={setProteinPerKg}
            min={PROTEIN_PER_KG_RANGE.min}
            max={proteinMax}
            step={PROTEIN_PER_KG_RANGE.step}
          />
          <AppText variant="caption" color="mutedForeground">
            {t("onboarding.macros.totalG", { amount: String(proteinGoal) })}
          </AppText>
        </View>

        <View className="gap-1">
          <AppText variant="label" color="macroFat">
            {t("onboarding.macros.fatLabel")} · {perKgText(currentFat)}
          </AppText>
          <IntensitySlider
            value={currentFat}
            onChange={setFatPerKg}
            min={FAT_PER_KG_RANGE.min}
            max={fatMax}
            step={FAT_PER_KG_RANGE.step}
          />
          <AppText variant="caption" color="mutedForeground">
            {t("onboarding.macros.totalG", { amount: String(fatGoal) })}
          </AppText>
        </View>

        <View className="gap-1">
          <AppText variant="label" color="macroCarbs">
            {t("onboarding.macros.carbLabel")}
          </AppText>
          <AppText variant="caption" color="mutedForeground">
            {t("onboarding.macros.totalG", { amount: String(carbGoal) })}
          </AppText>
        </View>
      </OnboardingStep>
    );
  }

  if (screen === "goals") {
    const waterValid = isWaterMlPerKgValid(waterMlPerKgValue);
    const waterGoalMl = waterValid ? calculateWaterGoalMl(weightKg, waterMlPerKgValue) : 0;

    return (
      <OnboardingStep
        step={stepIndex}
        title={t("onboarding.goals.title")}
        onBack={goBack}
        onNext={goNext}
        nextDisabled={!waterValid}
      >
        <View className="gap-1">
          <TextField
            label={t(isImperial ? "onboarding.goals.waterLabelImperial" : "onboarding.goals.waterLabel")}
            keyboardType="decimal-pad"
            value={isImperial ? waterFlOzPerLbInput : waterMlPerKgInput}
            onChangeText={(text) => {
              const next = sanitizeDecimalInput(text, DECIMAL_SEPARATOR);
              if (next === null) return;
              if (isImperial) setWaterFlOzPerLbInput(next);
              else setWaterMlPerKgInput(next);
            }}
            invalid={!waterValid}
          />
          {waterGoalMl > 0 && (
            <AppText variant="caption" color="mutedForeground">
              {isImperial ? `${formatFlOzValue(waterGoalMl)} fl oz` : `${formatLitersValue(waterGoalMl)}L`}
            </AppText>
          )}
        </View>

        <View className="gap-2">
          <AppText variant="label" color="mutedForeground">
            {t("onboarding.goals.stepsLabel")}
          </AppText>
          <Stepper value={stepsGoal} onChange={setStepsGoal} min={0} max={30000} step={500} />
        </View>

        {stepsGoal > 0 && steps.status === "undetermined" && (
          <View className="gap-2 rounded-md bg-card p-3">
            <AppText variant="bodySm" color="mutedForeground">
              {t("steps.permissionDescription")}
            </AppText>
            <Button label={t("steps.allowButton")} variant="secondary" onPress={steps.requestPermission} />
          </View>
        )}
      </OnboardingStep>
    );
  }

  if (screen === "summary") {
    const deltaMagnitude = computeDeltaMagnitude();
    const calorieGoal = goal ? calculateCalorieGoal(goal, tdee, deltaMagnitude) : tdee;
    const currentProtein = proteinPerKg ?? MACRO_SUGGESTIONS[goal ?? "MAINTAIN"].protein;
    const currentFat = fatPerKg ?? MACRO_SUGGESTIONS[goal ?? "MAINTAIN"].fat;
    const { proteinGoal, carbGoal, fatGoal } = calculateMacroGoals(calorieGoal, weightKg, currentProtein, currentFat);

    return (
      <OnboardingStep step={stepIndex} title={t("onboarding.summary.title")} onBack={goBack} onNext={goNext}>
        <View className="gap-1">
          <AppText variant="label" color="mutedForeground">
            {t("onboarding.summary.dailyGoalCard")}
          </AppText>
          <AppText variant="numberLg">{formatNumber(calorieGoal)}</AppText>
        </View>
        <View className="gap-1">
          <AppText variant="label" color="mutedForeground">
            {t("onboarding.summary.macrosCard")}
          </AppText>
          <AppText variant="bodyMd">
            P {proteinGoal}g · C {carbGoal}g · G {fatGoal}g
          </AppText>
        </View>
        <View className="gap-1">
          <AppText variant="label" color="mutedForeground">
            {t("onboarding.summary.objectiveCard")}
          </AppText>
          <AppText variant="bodyMd">{goal ? t(`dashboard.goal.types.${goal}`) : ""}</AppText>
        </View>
        <AppText variant="caption" color="mutedForeground">
          {t("onboarding.summary.infoNote")}
        </AppText>
      </OnboardingStep>
    );
  }

  return (
    <OnboardingStep
      step={stepIndex}
      title={t("onboarding.checkIn.title")}
      subtitle={t("onboarding.checkIn.subtitle")}
      onBack={goBack}
      onNext={() => checkInMutation.mutate()}
      nextLabel={checkInMutation.isPending ? t("onboarding.checkIn.saving") : t("onboarding.checkIn.finishButton")}
      nextDisabled={!checkInWeekday || !measurementFrequency || checkInMutation.isPending}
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

      <View className="gap-1.5">
        <AppText variant="label" color="mutedForeground">
          {t("onboarding.checkIn.frequencyLabel")}
        </AppText>
        <Pressable
          onPress={() => setFrequencySheetOpen(true)}
          className="flex-row items-center justify-between rounded-md border border-input px-3 py-2.5"
        >
          <AppText variant="bodyMd">
            {measurementFrequency ? t(`measurementFrequency.${measurementFrequency}.label`) : t("common.selectPlaceholder")}
          </AppText>
          <ChevronDown size={18} color={colors.mutedForeground} />
        </Pressable>
      </View>

      <OptionListSheet
        open={weekdaySheetOpen}
        onOpenChange={setWeekdaySheetOpen}
        options={DAY_OF_WEEK_OPTIONS.map((option) => ({ value: option.value, label: t(`dayOfWeek.${option.value}`) }))}
        value={checkInWeekday ?? "MONDAY"}
        onSelect={setCheckInWeekday}
      />
      <OptionListSheet
        open={frequencySheetOpen}
        onOpenChange={setFrequencySheetOpen}
        options={MEASUREMENT_FREQUENCY_OPTIONS.map((option) => ({
          value: option.value,
          label: t(`measurementFrequency.${option.value}.label`),
        }))}
        value={measurementFrequency ?? "EVERY_CHECKIN"}
        onSelect={setMeasurementFrequency}
      />
    </OnboardingStep>
  );
}
