import { Field, handleSubmit, useForm } from "@formisch/react-native";
import { useMutation } from "@tanstack/react-query";
import { Button, FieldError } from "heroui-native";

import { AuthScreen } from "@/components/auth-screen";
import { FormField } from "@/components/form-field";
import { signOut } from "@/lib/auth";
import { ResetPasswordSchema } from "@/lib/schemas";
import { supabase } from "@/lib/supabase";

async function savePassword(password: string) {
  // Success ends the recovery state, and the root layout moves to the home screen.
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}

export default function ResetPasswordScreen() {
  const form = useForm({ schema: ResetPasswordSchema });
  const save = useMutation({ mutationFn: savePassword, networkMode: "always" });
  const cancel = useMutation({ mutationFn: signOut, networkMode: "always" });
  const submit = handleSubmit(form, ({ password }) => save.mutateAsync(password));

  return (
    <AuthScreen>
      <Field of={form} path={["password"]}>
        {(field) => (
          <FormField
            {...field.props}
            value={field.input}
            errors={field.errors}
            label="New password"
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            onSubmitEditing={submit}
          />
        )}
      </Field>
      <FieldError isInvalid={!!form.errors}>{form.errors?.[0]}</FieldError>
      <FieldError isInvalid={!!cancel.error}>{cancel.error?.message}</FieldError>
      <Button isDisabled={form.isSubmitting || cancel.isPending} onPress={submit}>
        Save password
      </Button>
      <Button
        variant="ghost"
        isDisabled={form.isSubmitting || cancel.isPending}
        onPress={() => cancel.mutate()}
      >
        Cancel
      </Button>
    </AuthScreen>
  );
}
