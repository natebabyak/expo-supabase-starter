import { Field, handleSubmit, useForm } from "@formisch/react-native";
import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { Button, FieldError } from "heroui-native";
import type * as v from "valibot";

import { AuthScreen } from "@/components/auth-screen";
import { FormField } from "@/components/form-field";
import { SocialSignIn } from "@/components/social-sign-in";
import { getRedirectUrl } from "@/lib/auth";
import { SignUpSchema } from "@/lib/schemas";
import { supabase } from "@/lib/supabase";

async function signUp({ email, password }: v.InferOutput<typeof SignUpSchema>) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: getRedirectUrl() },
  });
  if (error) throw error;

  // A session here means email confirmation is off and the user is signed in.
  if (!data.session) {
    router.push({ pathname: "/verify-code", params: { email, type: "signup" } });
  }
}

export default function SignUpScreen() {
  const form = useForm({ schema: SignUpSchema });
  const signUpMutation = useMutation({ mutationFn: signUp, networkMode: "always" });
  const submit = handleSubmit(form, (values) => signUpMutation.mutateAsync(values));

  return (
    <AuthScreen>
      <SocialSignIn disabled={form.isSubmitting} />
      <Field of={form} path={["email"]}>
        {(field) => (
          <FormField
            {...field.props}
            value={field.input}
            errors={field.errors}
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
            label="Password"
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            onSubmitEditing={submit}
          />
        )}
      </Field>
      <FieldError isInvalid={!!form.errors}>{form.errors?.[0]}</FieldError>
      <Button isDisabled={form.isSubmitting} onPress={submit}>
        Sign up
      </Button>
    </AuthScreen>
  );
}
