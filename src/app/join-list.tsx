import { Field, handleSubmit, useForm } from "@formisch/react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { Button, FieldError } from "heroui-native";

import { FormField } from "@/components/form-field";
import { Sheet } from "@/components/sheet";
import { joinList, listsQuery } from "@/lib/lists";
import { JoinListSchema } from "@/lib/schemas";

export default function JoinListSheet() {
  const queryClient = useQueryClient();
  const form = useForm({ schema: JoinListSchema });
  const join = useMutation({
    mutationFn: joinList,
    networkMode: "always",
    onSuccess: async (id) => {
      await queryClient.invalidateQueries({ queryKey: listsQuery.queryKey });
      router.dismiss();
      router.push({ pathname: "/lists/[id]", params: { id } });
    },
  });
  const submit = handleSubmit(form, ({ code }) => join.mutateAsync(code));

  return (
    <Sheet title="Join a list">
      <Field of={form} path={["code"]}>
        {(field) => (
          <FormField
            {...field.props}
            testID="invite-code-input"
            value={field.input}
            errors={field.errors}
            label="Invite code"
            autoCapitalize="characters"
            autoFocus
            onSubmitEditing={submit}
          />
        )}
      </Field>
      <FieldError isInvalid={!!form.errors}>{form.errors?.[0]}</FieldError>
      <Button testID="join-list" isDisabled={form.isSubmitting} onPress={submit}>
        Join list
      </Button>
    </Sheet>
  );
}
