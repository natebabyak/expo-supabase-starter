import { Field, handleSubmit, useForm } from "@formisch/react-native";
import { isAuthApiError } from "@supabase/supabase-js";
import { useMutation } from "@tanstack/react-query";
import { Link, router } from "expo-router";
import { Button, FieldError } from "heroui-native";
import type * as v from "valibot";

import { AuthScreen } from "@/components/auth-screen";
import { FormField } from "@/components/form-field";
import { SocialSignIn } from "@/components/social-sign-in";
import { getRedirectUrl } from "@/lib/auth";
import { LoginSchema } from "@/lib/schemas";
import { supabase } from "@/lib/supabase";

async function logIn({ email, password }: v.InferOutput<typeof LoginSchema>) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  // Unconfirmed account: send a new code and let the user finish signing up.
  if (isAuthApiError(error) && error.code === "email_not_confirmed") {
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: getRedirectUrl() },
    });
    if (resendError) throw resendError;
    router.push({ pathname: "/verify-code", params: { email, type: "signup" } });
    return;
  }
  if (error) throw error;
}

export default function LoginScreen() {
  const form = useForm({ schema: LoginSchema });
  const login = useMutation({ mutationFn: logIn, networkMode: "always" });
  // Formisch shows an error thrown here in `form.errors`.
  const submit = handleSubmit(form, (values) => login.mutateAsync(values));

  return (
    <AuthScreen>
      <SocialSignIn disabled={form.isSubmitting} />
      <Field of={form} path={["email"]}>
        {(field) => (
          <FormField
            {...field.props}
            value={field.input}
            errors={field.errors}
            testID="login-email"
            label="Email"
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
          />
        )}
      </Field>
      <Field of={form} path={["password"]}>
        {(field) => (
          <FormField
            {...field.props}
            value={field.input}
            errors={field.errors}
            testID="login-password"
            label="Password"
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
            onSubmitEditing={submit}
          />
        )}
      </Field>
      <FieldError isInvalid={!!form.errors}>{form.errors?.[0]}</FieldError>
      <Button testID="login" isDisabled={form.isSubmitting} onPress={submit}>
        Log in
      </Button>
      <Link href="/forgot-password" asChild>
        <Button variant="ghost">Forgot password?</Button>
      </Link>
      <Link href="/sign-up" asChild>
        <Button variant="ghost">Create an account</Button>
      </Link>
    </AuthScreen>
  );
}
