import { Field, handleSubmit, useForm } from "@formisch/react-native";
import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { Button, FieldError } from "heroui-native";
import type * as v from "valibot";

import { AuthScreen } from "@/components/auth-screen";
import { FormField } from "@/components/form-field";
import { getRedirectUrl } from "@/lib/auth";
import { ForgotPasswordSchema } from "@/lib/schemas";
import { supabase } from "@/lib/supabase";

async function sendCode({ email }: v.InferOutput<typeof ForgotPasswordSchema>) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: getRedirectUrl(),
  });
  if (error) throw error;
  router.push({ pathname: "/verify-code", params: { email, type: "recovery" } });
}

export default function ForgotPasswordScreen() {
  const form = useForm({ schema: ForgotPasswordSchema });
  const send = useMutation({ mutationFn: sendCode, networkMode: "always" });
  const submit = handleSubmit(form, (values) => send.mutateAsync(values));

  return (
    <AuthScreen>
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
            onSubmitEditing={submit}
          />
        )}
      </Field>
      <FieldError isInvalid={!!form.errors}>{form.errors?.[0]}</FieldError>
      <Button isDisabled={form.isSubmitting} onPress={submit}>
        Send reset email
      </Button>
    </AuthScreen>
  );
}
