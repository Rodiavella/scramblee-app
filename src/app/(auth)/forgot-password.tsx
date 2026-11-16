import { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { useMutation } from "@tanstack/react-query";
import { Check } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  completePasswordReset,
  confirmPasswordReset,
  startPasswordReset,
} from "@/api/auth";
import { ApiError } from "@/api/client";
import { AuthBackButton } from "@/components/auth/AuthBackButton";
import { AuthScreenLayout } from "@/components/auth/AuthScreenLayout";
import { OtpField } from "@/components/auth/OtpField";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/PasswordField";
import { TextField } from "@/components/ui/TextField";
import { useLocale } from "@/i18n";
import {
  createForgotPasswordEmailSchema,
  createResetPasswordSchema,
  type ForgotPasswordEmailFormInput,
  type ResetPasswordFormInput,
} from "@/lib/schemas/forgot-password";
import { colors } from "@/theme/colors";

const RESEND_COOLDOWN_SECONDS = 60;

type Phase = "email" | "code" | "newPassword" | "done";

function formatCooldown(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

/**
 * Ported from the prototype's 4 screens. Reuses the same OTP
 * confirmation UX/copy as register.tsx's code step (resend-as-inline-
 * word, cooldown sentence) since the wording is identical there, but
 * this is a standalone flow, not a continuation of registration — no
 * verificationToken from email-verification carries over, and the
 * code here is tied to /auth/password-reset/*, a separate backend
 * flow that issues its own resetToken.
 */
export default function ForgotPasswordScreen() {
  const { t, locale } = useLocale();
  const insets = useSafeAreaInsets();

  const [phase, setPhase] = useState<Phase>("email");
  const [email, setEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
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

  const emailForm = useForm<ForgotPasswordEmailFormInput>({
    resolver: zodResolver(createForgotPasswordEmailSchema(t)),
    defaultValues: { email: "" },
  });

  const passwordForm = useForm<ResetPasswordFormInput>({
    resolver: zodResolver(createResetPasswordSchema(t)),
    defaultValues: { password: "" },
  });

  const startMutation = useMutation({
    mutationFn: (payload: ForgotPasswordEmailFormInput) => startPasswordReset(payload.email, locale),
    onSuccess: (_, payload) => {
      setEmail(payload.email);
      setCode("");
      setCodeError(null);
      setResendAvailableAt(Date.now() + RESEND_COOLDOWN_SECONDS * 1000);
      setPhase("code");
    },
  });

  const confirmMutation = useMutation({
    mutationFn: (otp: string) => confirmPasswordReset(email, otp),
    onSuccess: (data) => {
      setResetToken(data.resetToken);
      setPhase("newPassword");
    },
    onError: (error) => {
      setCodeError(error instanceof ApiError ? error.message : t("emailVerification.genericError"));
    },
  });

  const completeMutation = useMutation({
    mutationFn: (payload: ResetPasswordFormInput) => completePasswordReset(resetToken, payload.password),
    onSuccess: () => setPhase("done"),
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

  if (phase === "done") {
    return (
      <View className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center gap-4 px-6">
          <View className="size-20 items-center justify-center rounded-full bg-muted">
            <Check size={36} color={colors.statusSuccess} />
          </View>
          <View className="items-center gap-2">
            <AppText variant="headingXl" style={{ textAlign: "center" }}>
              {t("resetPassword.doneTitle")}
            </AppText>
            <AppText variant="bodyMd" color="mutedForeground" style={{ textAlign: "center" }}>
              {t("resetPassword.doneSubtitle")}
            </AppText>
          </View>
        </View>
        <View style={{ paddingBottom: insets.bottom + 24 }} className="px-6 pt-2">
          <Button
            label={t("resetPassword.doneAction")}
            onPress={() => router.replace("/login")}
            className="min-h-12"
          />
        </View>
      </View>
    );
  }

  return (
    <AuthScreenLayout
      header={
        <AuthBackButton
          label={t("common.back")}
          onPress={() => {
            if (phase === "email") router.back();
            else if (phase === "code") setPhase("email");
            else setPhase("code");
          }}
        />
      }
      footer={
        phase === "email" ? (
          <>
            <Button
              label={startMutation.isPending ? t("resetPassword.sendingCode") : t("resetPassword.sendCodeButton")}
              onPress={() => void emailForm.handleSubmit((data) => startMutation.mutate(data))()}
              loading={startMutation.isPending}
              className="min-h-12"
            />
            <Pressable className="self-center" onPress={() => router.replace("/login")}>
              <AppText variant="bodySm" color="primary">
                {t("resetPassword.backToLogin")}
              </AppText>
            </Pressable>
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
            <Pressable className="self-center" onPress={() => setPhase("email")}>
              <AppText variant="bodySm" color="primary">
                {t("emailVerification.changeEmail")}
              </AppText>
            </Pressable>
          </>
        ) : (
          <Button
            label={completeMutation.isPending ? t("resetPassword.saving") : t("resetPassword.saveButton")}
            onPress={() => void passwordForm.handleSubmit((data) => completeMutation.mutate(data))()}
            loading={completeMutation.isPending}
            className="min-h-12"
          />
        )
      }
    >
      {phase === "email" && (
        <>
          <View className="gap-2">
            <AppText variant="headingXl">{t("resetPassword.emailTitle")}</AppText>
            <AppText variant="bodyMd" color="mutedForeground">
              {t("resetPassword.emailSubtitle")}
            </AppText>
          </View>

          {startMutation.isError && (
            <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
              {startMutation.error instanceof ApiError
                ? startMutation.error.message
                : t("resetPassword.genericError")}
            </AppText>
          )}

          <Controller
            control={emailForm.control}
            name="email"
            render={({ field, fieldState }) => (
              <TextField
                label={t("resetPassword.emailLabel")}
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
        </>
      )}

      {phase === "code" && (
        <>
          <View className="gap-2">
            <AppText variant="headingXl">{t("emailVerification.title")}</AppText>
            <AppText variant="bodyMd" color="mutedForeground">
              {t("resetPassword.codeSubtitlePrefix")}
              <AppText variant="bodyMd" color="foreground">
                {email}
              </AppText>
              {t("resetPassword.codeSubtitleSuffix")}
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
                  if (!startMutation.isPending) startMutation.mutate({ email });
                }}
              >
                {t("emailVerification.resendButton")}
              </AppText>
            </AppText>
          )}
        </>
      )}

      {phase === "newPassword" && (
        <>
          <View className="gap-2">
            <AppText variant="headingXl">{t("resetPassword.newPasswordTitle")}</AppText>
            <AppText variant="bodyMd" color="mutedForeground">
              {t("resetPassword.newPasswordSubtitle")}
            </AppText>
          </View>

          {completeMutation.isError && (
            <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
              {completeMutation.error instanceof ApiError
                ? completeMutation.error.message
                : t("resetPassword.saveGenericError")}
            </AppText>
          )}

          <View className="gap-1.5">
            <Controller
              control={passwordForm.control}
              name="password"
              render={({ field, fieldState }) => (
                <PasswordField
                  label={t("resetPassword.newPasswordLabel")}
                  placeholder={t("resetPassword.newPasswordPlaceholder")}
                  textContentType="newPassword"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={fieldState.error?.message}
                />
              )}
            />
            <AppText variant="caption" color="mutedForeground">
              {t("resetPassword.newPasswordHint")}
            </AppText>
          </View>
        </>
      )}
    </AuthScreenLayout>
  );
}
