import { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, router } from "expo-router";
import { useMutation } from "@tanstack/react-query";
import { Pressable, View } from "react-native";
import {
  confirmEmailVerification,
  registerUser,
  startEmailVerification,
  type RegisterPayload,
} from "@/api/auth";
import { ApiError } from "@/api/client";
import { useAuth } from "@/auth/AuthContext";
import { AuthScreenLayout } from "@/components/auth/AuthScreenLayout";
import { OtpField } from "@/components/auth/OtpField";
import { RegisterStepHeader } from "@/components/auth/RegisterStepHeader";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { PasswordField } from "@/components/ui/PasswordField";
import { TextField } from "@/components/ui/TextField";
import { useLocale } from "@/i18n";
import { formatBirthDateInput } from "@/lib/birth-date";
import { formatNameInput } from "@/lib/person-name";
import {
  createFinishSchema,
  createStartSchema,
  type FinishFormInput,
  type StartFormInput,
} from "@/lib/schemas/register";

const RESEND_COOLDOWN_SECONDS = 60;
const TOTAL_STEPS = 3;

type Phase = "start" | "code" | "finish";

const PHASE_STEP_INDEX: Record<Phase, number> = {
  start: 0,
  code: 1,
  finish: 2,
};

function formatCooldown(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

/**
 * Ported from fitmate-frontend's (auth)/register/page.tsx, trimmed: no
 * Google sign-up path, no tappable Terms/Privacy links (just colored
 * emphasis within the checkbox sentence — same visual-only treatment as
 * the login screen's "esqueci minha senha"), and the OTP step is
 * inlined here rather than a generic reusable component (the web's
 * reuse of that component for password reset is a separate, not-yet-
 * built mobile feature).
 */
export default function RegisterScreen() {
  const auth = useAuth();
  const { t, locale } = useLocale();

  const [phase, setPhase] = useState<Phase>("start");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [verificationToken, setVerificationToken] = useState("");
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [resendAvailableAt, setResendAvailableAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (phase !== "code") return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [phase]);

  const cooldownSeconds = Math.max(0, Math.ceil((resendAvailableAt - now) / 1000));

  const startForm = useForm<StartFormInput>({
    resolver: zodResolver(createStartSchema(t)),
    defaultValues: { fullName: "", email: "" },
  });

  const finishForm = useForm<FinishFormInput>({
    resolver: zodResolver(createFinishSchema(t)),
    defaultValues: { birthDate: "", password: "", acceptTerms: false },
  });

  const startMutation = useMutation({
    mutationFn: (payload: StartFormInput) => startEmailVerification(payload.email, locale),
    onSuccess: (_, payload) => {
      setFullName(payload.fullName);
      setEmail(payload.email);
      setCode("");
      setCodeError(null);
      setResendAvailableAt(Date.now() + RESEND_COOLDOWN_SECONDS * 1000);
      setPhase("code");
    },
  });

  const confirmMutation = useMutation({
    mutationFn: (otp: string) => confirmEmailVerification(email, otp),
    onSuccess: (data) => {
      setVerificationToken(data.verificationToken);
      setPhase("finish");
    },
    onError: (error) => {
      setCodeError(error instanceof ApiError ? error.message : t("emailVerification.genericError"));
    },
  });

  const registerMutation = useMutation({
    mutationFn: (payload: RegisterPayload) => registerUser(payload),
    onSuccess: (data) => {
      void auth.login(data);
    },
  });

  const confirmingRef = useRef(false);
  function submitCode(otp: string) {
    if (otp.length !== 6 || confirmingRef.current) return;
    confirmingRef.current = true;
    setCodeError(null);
    confirmMutation.mutate(otp, {
      onSettled: () => {
        confirmingRef.current = false;
      },
    });
  }

  function onSubmitFinish(data: FinishFormInput) {
    registerMutation.mutate({
      email,
      verificationToken,
      fullName,
      birthDate: data.birthDate,
      password: data.password,
      acceptTerms: true,
      language: locale,
    });
  }

  function handleBack() {
    if (phase === "start") {
      router.back();
    } else if (phase === "code") {
      setPhase("start");
    } else {
      setPhase("code");
    }
  }

  return (
    <AuthScreenLayout
      header={
        <RegisterStepHeader
          stepIndex={PHASE_STEP_INDEX[phase]}
          totalSteps={TOTAL_STEPS}
          backLabel={t("common.back")}
          progressLabel={t("register.stepProgressLabel", {
            step: String(PHASE_STEP_INDEX[phase] + 1),
            total: String(TOTAL_STEPS),
          })}
          onBack={handleBack}
        />
      }
      footer={
        phase === "start" ? (
          <>
            <Button
              label={startMutation.isPending ? t("register.sendingCode") : t("register.continueButton")}
              onPress={() => void startForm.handleSubmit((data) => startMutation.mutate(data))()}
              loading={startMutation.isPending}
              className="min-h-12"
            />
            <View className="flex-row items-center justify-center gap-1">
              <AppText variant="bodySm" color="mutedForeground">
                {t("register.haveAccount")}
              </AppText>
              <Link href="/login">
                <AppText variant="bodySm" color="primary">
                  {t("register.loginLink")}
                </AppText>
              </Link>
            </View>
          </>
        ) : phase === "code" ? (
          <>
            <Button
              label={confirmMutation.isPending ? t("emailVerification.confirming") : t("emailVerification.confirmButton")}
              onPress={() => submitCode(code)}
              loading={confirmMutation.isPending}
              disabled={code.length !== 6}
              className="min-h-12"
            />
            <Pressable className="self-center" onPress={() => setPhase("start")}>
              <AppText variant="bodySm" color="primary">
                {t("emailVerification.changeEmail")}
              </AppText>
            </Pressable>
          </>
        ) : (
          <Button
            label={registerMutation.isPending ? t("register.creatingAccount") : t("register.createAccountButton")}
            onPress={() => void finishForm.handleSubmit(onSubmitFinish)()}
            loading={registerMutation.isPending}
            className="min-h-12"
          />
        )
      }
    >
      {phase === "start" && (
        <>
          <View className="gap-2">
            <AppText variant="headingXl">{t("register.startTitle")}</AppText>
            <AppText variant="bodyMd" color="mutedForeground">
              {t("register.startSubtitle")}
            </AppText>
          </View>

          {startMutation.isError && (
            <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
              {startMutation.error instanceof ApiError
                ? startMutation.error.message
                : t("register.emailGenericError")}
            </AppText>
          )}

          <Controller
            control={startForm.control}
            name="fullName"
            render={({ field, fieldState }) => (
              <TextField
                label={t("register.fullNameLabel")}
                placeholder={t("register.fullNamePlaceholder")}
                autoCapitalize="words"
                autoCorrect={false}
                textContentType="name"
                value={field.value}
                onChangeText={(value) => field.onChange(formatNameInput(value))}
                onBlur={field.onBlur}
                error={fieldState.error?.message}
              />
            )}
          />

          <View className="gap-1.5">
            <Controller
              control={startForm.control}
              name="email"
              render={({ field, fieldState }) => (
                <TextField
                  label={t("register.emailLabel")}
                  placeholder={t("common.emailPlaceholder")}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  textContentType="emailAddress"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={fieldState.error?.message}
                />
              )}
            />
            <AppText variant="caption" color="mutedForeground">
              {t("register.emailHint")}
            </AppText>
          </View>
        </>
      )}

      {phase === "code" && (
        <>
          <View className="gap-2">
            <AppText variant="headingXl">{t("emailVerification.title")}</AppText>
            <AppText variant="bodyMd" color="mutedForeground">
              {t("emailVerification.subtitle", { email })}
            </AppText>
          </View>

          <OtpField
            value={code}
            onChange={(value) => {
              setCode(value);
              setCodeError(null);
            }}
            invalid={!!codeError}
            onComplete={submitCode}
          />

          {codeError ? (
            <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
              {codeError}
            </AppText>
          ) : cooldownSeconds > 0 ? (
            <AppText variant="bodySm" color="mutedForeground">
              {t("emailVerification.resendHint", { time: formatCooldown(cooldownSeconds) })}
            </AppText>
          ) : (
            <AppText variant="bodySm" color="mutedForeground">
              {t("emailVerification.resendHintPrefix")}{" "}
              <AppText
                variant="bodySm"
                color="primary"
                onPress={() => {
                  if (!startMutation.isPending) startMutation.mutate({ fullName, email });
                }}
              >
                {t("emailVerification.resendButton")}
              </AppText>
            </AppText>
          )}
        </>
      )}

      {phase === "finish" && (
        <>
          <View className="gap-2">
            <AppText variant="headingXl">{t("register.finishTitle")}</AppText>
            <AppText variant="bodyMd" color="mutedForeground">
              {t("register.finishSubtitle")}
            </AppText>
          </View>

          {registerMutation.isError && (
            <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
              {registerMutation.error instanceof ApiError
                ? registerMutation.error.message
                : t("register.genericError")}
            </AppText>
          )}

          <View className="gap-1.5">
            <Controller
              control={finishForm.control}
              name="birthDate"
              render={({ field, fieldState }) => (
                <TextField
                  label={t("register.birthDateLabel")}
                  placeholder={t("register.birthDatePlaceholder")}
                  keyboardType="number-pad"
                  textContentType="none"
                  value={field.value}
                  onChangeText={(value) => field.onChange(formatBirthDateInput(value, field.value))}
                  onBlur={field.onBlur}
                  error={fieldState.error?.message}
                />
              )}
            />
            <AppText variant="caption" color="mutedForeground">
              {t("register.birthDateHint")}
            </AppText>
          </View>

          <Controller
            control={finishForm.control}
            name="password"
            render={({ field, fieldState }) => (
              <PasswordField
                label={t("register.passwordLabel")}
                placeholder={t("register.passwordPlaceholder")}
                textContentType="newPassword"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error?.message}
              />
            )}
          />

          <Controller
            control={finishForm.control}
            name="acceptTerms"
            render={({ field, fieldState }) => (
              <View className="gap-1.5">
                <Pressable
                  onPress={() => field.onChange(!field.value)}
                  className="flex-row items-start gap-2.5"
                >
                  <View className="pt-0.5">
                    <Checkbox checked={field.value} onChange={field.onChange} invalid={!!fieldState.error} />
                  </View>
                  <AppText variant="bodySm" color="mutedForeground" className="flex-1">
                    {t("register.termsPrefix")}
                    <AppText variant="bodySm" color="primary">
                      {t("register.termsLink")}
                    </AppText>
                    {t("register.termsMiddle")}
                    <AppText variant="bodySm" color="primary">
                      {t("register.privacyLink")}
                    </AppText>
                    {t("register.termsSuffix")}
                  </AppText>
                </Pressable>
                {fieldState.error && (
                  <AppText variant="caption" color="destructive" accessibilityRole="alert">
                    {fieldState.error.message}
                  </AppText>
                )}
              </View>
            )}
          />
        </>
      )}
    </AuthScreenLayout>
  );
}
