import { Field, handleSubmit, useForm } from "@formisch/react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { Button, FieldError } from "heroui-native";

import { FormField } from "@/components/form-field";
import { Sheet } from "@/components/sheet";
import { createList, listsQuery } from "@/lib/lists";
import { ListSchema } from "@/lib/schemas";

export default function NewListSheet() {
  const queryClient = useQueryClient();
  const form = useForm({ schema: ListSchema });
  const create = useMutation({
    mutationFn: createList,
    networkMode: "always",
    onSuccess: async (id) => {
      await queryClient.invalidateQueries({ queryKey: listsQuery.queryKey });
      router.dismiss();
      router.push({ pathname: "/lists/[id]", params: { id } });
    },
  });
  const submit = handleSubmit(form, ({ name }) => create.mutateAsync(name));

  return (
    <Sheet title="New list">
      <Field of={form} path={["name"]}>
        {(field) => (
          <FormField
            {...field.props}
            testID="new-list-input"
            value={field.input}
            errors={field.errors}
            label="Name"
            placeholder="Weekly shop"
            autoCapitalize="sentences"
            autoFocus
            onSubmitEditing={submit}
          />
        )}
      </Field>
      <FieldError isInvalid={!!form.errors}>{form.errors?.[0]}</FieldError>
      <Button testID="create-list" isDisabled={form.isSubmitting} onPress={submit}>
        Create list
      </Button>
    </Sheet>
  );
}
