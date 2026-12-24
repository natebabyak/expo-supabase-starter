import { Field, handleSubmit, useForm } from "@formisch/react-native";
import { useQuery } from "@tanstack/react-query";
import * as Crypto from "expo-crypto";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { Button, FieldError, useToast } from "heroui-native";
import { useState } from "react";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { FormField } from "@/components/form-field";
import { FormScreen } from "@/components/form-screen";
import { Empty, Loading } from "@/components/states";
import { t } from "@/lib/i18n";
import { type Note, notesQuery, useDeleteNote, useSaveNote } from "@/lib/notes";
import { NoteSchema } from "@/lib/schemas";

/** Edits a note. The ID "new" creates one. */
export default function NoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const notes = useQuery(notesQuery);
  const note = notes.data?.find((candidate) => candidate.id === id);

  if (id !== "new" && !note) {
    return notes.isPending ? <Loading /> : <Empty title={t.notes.missing} />;
  }
  return <NoteForm note={note} />;
}

function NoteForm({ note }: { note?: Note }) {
  const [id] = useState(() => note?.id ?? Crypto.randomUUID());
  const [isConfirming, setIsConfirming] = useState(false);
  const save = useSaveNote();
  const remove = useDeleteNote();
  const { toast } = useToast();
  const form = useForm({
    schema: NoteSchema,
    initialInput: { title: note?.title ?? "", body: note?.body ?? "" },
  });

  const submit = handleSubmit(form, async (values) => {
    await save.mutateAsync({ id, ...values, isNew: !note });
    toast.show({ variant: "success", label: t.notes.saved });
    router.back();
  });

  async function deleteNote() {
    await remove.mutateAsync(id);
    toast.show(t.notes.deleted);
    router.back();
  }

  return (
    <FormScreen>
      <Stack.Screen options={{ title: note ? t.notes.edit : t.notes.new }} />
      <Field of={form} path={["title"]}>
        {(field) => (
          <FormField
            {...field.props}
            testID="note-title"
            value={field.input}
            errors={field.errors}
            label={t.notes.title}
            autoCapitalize="sentences"
            autoCorrect
          />
        )}
      </Field>
      <Field of={form} path={["body"]}>
        {(field) => (
          <FormField
            {...field.props}
            testID="note-body"
            value={field.input}
            errors={field.errors}
            label={t.notes.body}
            autoCapitalize="sentences"
            autoCorrect
            multiline
            textAlignVertical="top"
            className="min-h-40"
          />
        )}
      </Field>
      <FieldError isInvalid={!!(form.errors ?? remove.error)}>
        {form.errors?.[0] ?? remove.error?.message}
      </FieldError>
      <Button testID="save-note" isDisabled={form.isSubmitting} onPress={submit}>
        {t.common.save}
      </Button>
      {note && (
        <Button
          testID="delete-note"
          variant="danger-soft"
          isDisabled={remove.isPending}
          onPress={() => setIsConfirming(true)}
        >
          {t.common.delete}
        </Button>
      )}
      <ConfirmDialog
        isOpen={isConfirming}
        onOpenChange={setIsConfirming}
        title={t.notes.deleteTitle}
        description={t.notes.deleteBody}
        confirmLabel={t.common.delete}
        onConfirm={() => void deleteNote()}
      />
    </FormScreen>
  );
}
