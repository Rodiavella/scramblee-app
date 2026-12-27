import { useCallback, useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "expo-router";
import { useMutation } from "@tanstack/react-query";
import { Keyboard, ScrollView, TextInput, View } from "react-native";
import { loginUser } from "@/api/auth";
import { ApiError } from "@/api/client";
import { useAuth } from "@/auth/AuthContext";
import { AuthScreenLayout } from "@/components/auth/AuthScreenLayout";
import { BrandMark } from "@/components/auth/BrandMark";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/PasswordField";
import { TextField } from "@/components/ui/TextField";
import { useLocale } from "@/i18n";
import { createLoginSchema, type LoginFormInput } from "@/lib/schemas/login";

const KEYBOARD_SCROLL_ROOM = 400;

export default function LoginScreen() {
  const auth = useAuth();
  const { t } = useLocale();
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const formRef = useRef<React.ComponentRef<typeof View>>(null);

  const centerForm = useCallback(() => {
    const scroll = scrollRef.current;
    const inner = scroll?.getInnerViewRef();
    const form = formRef.current;
    if (!scroll || !inner || !form) return;
    scroll.measureInWindow((_x, _y, _width, viewportHeight) => {
      form.measureLayout(inner, (_fx, formY, _fw, formHeight) => {
        scroll.scrollTo({ y: Math.max(0, formY + formHeight / 2 - viewportHeight / 2), animated: true });
      });
    });
  }, []);

  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboardVisible(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  useEffect(() => {
    if (!keyboardVisible) return;
    const timeout = setTimeout(centerForm, 50);
    return () => clearTimeout(timeout);
  }, [keyboardVisible, centerForm]);

  const form = useForm<LoginFormInput>({
    resolver: zodResolver(createLoginSchema(t)),
    defaultValues: { email: "", password: "" },
  });

  const mutation = useMutation({
    mutationFn: loginUser,
    onSuccess: (data) => {
      void auth.login(data);
    },
  });

  function onSubmit(data: LoginFormInput) {
    mutation.mutate(data);
  }

  return (
    <AuthScreenLayout
      scrollRef={scrollRef}
      automaticallyAdjustKeyboardInsets={false}
      footer={
        <>
          <Button
            label={mutation.isPending ? t("login.submitting") : t("login.submit")}
            onPress={() => void form.handleSubmit(onSubmit)()}
            loading={mutation.isPending}
            className="min-h-12"
          />
          <View className="flex-row items-center justify-center gap-1">
            <AppText variant="bodySm" color="mutedForeground">
              {t("login.noAccount")}
            </AppText>
            <Link href="/register">
              <AppText variant="bodySm" color="primary">
                {t("login.createAccount")}
              </AppText>
            </Link>
          </View>
        </>
      }
    >
      <View className="items-center gap-4 pb-2">
        <BrandMark />
        <AppText variant="headingXl">{t("login.title")}</AppText>
      </View>

      {auth.sessionExpired && (
        <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
          {t("login.sessionExpired")}
        </AppText>
      )}

      {mutation.isError && (
        <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
          {mutation.error instanceof ApiError ? mutation.error.message : t("login.genericError")}
        </AppText>
      )}

      <View ref={formRef} className="gap-4">
        <Controller
          control={form.control}
          name="email"
          render={({ field, fieldState }) => (
            <TextField
              label={t("login.emailLabel")}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => passwordRef.current?.focus()}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={fieldState.error?.message}
            />
          )}
        />

        <View className="gap-1.5">
          <Controller
            control={form.control}
            name="password"
            render={({ field, fieldState }) => (
              <PasswordField
                ref={passwordRef}
                label={t("login.passwordLabel")}
                textContentType="password"
                returnKeyType="go"
                onSubmitEditing={() => void form.handleSubmit(onSubmit)()}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error?.message}
              />
            )}
          />
          <View className="items-end">
            <Link href="/forgot-password">
              <AppText variant="bodySm" color="primary">
                {t("login.forgotPassword")}
              </AppText>
            </Link>
          </View>
        </View>
      </View>

      {keyboardVisible && <View style={{ height: KEYBOARD_SCROLL_ROOM }} />}
    </AuthScreenLayout>
  );
}
