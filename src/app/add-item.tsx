import { Field, handleSubmit, reset, useForm } from "@formisch/react-native";
import * as Crypto from "expo-crypto";
import { useLocalSearchParams } from "expo-router";
import { Button, FieldError, Label, TagGroup } from "heroui-native";

import { FormField } from "@/components/form-field";
import { Sheet } from "@/components/sheet";
import { CATEGORIES, type CategoryId } from "@/lib/categories";
import { useAddItem } from "@/lib/lists";
import { ItemSchema } from "@/lib/schemas";

export default function AddItemSheet() {
  const { listId } = useLocalSearchParams<{ listId: string }>();
  const addItem = useAddItem(listId);
  const form = useForm({ schema: ItemSchema, initialInput: { category: "other" } });
  // The sheet stays open, so you can add several items. Swipe it down when done.
  const submit = handleSubmit(form, ({ name, category }) => {
    // Not awaited: the item shows right away, and you can type the next one.
    addItem.mutate({ id: Crypto.randomUUID(), name, category });
    // Keep the category: you often add several things from the same aisle.
    reset(form, { initialInput: { name: "", category } });
  });

  return (
    <Sheet title="Add items">
      <Field of={form} path={["name"]}>
        {(field) => (
          <FormField
            {...field.props}
            testID="add-item-input"
            value={field.input}
            errors={field.errors}
            label="Item"
            placeholder="Milk"
            autoCapitalize="sentences"
            autoCorrect
            autoFocus
            returnKeyType="done"
            // Keep the keyboard up after each item.
            submitBehavior="submit"
            onSubmitEditing={submit}
          />
        )}
      </Field>
      <Field of={form} path={["category"]}>
        {(field) => (
          <TagGroup
            selectionMode="single"
            selectedKeys={field.input ? [field.input] : []}
            onSelectionChange={(keys) => {
              // Pressing the selected tag would clear it, so ignore that.
              const [category] = keys;
              if (category) field.onChange(category as CategoryId);
            }}
          >
            <Label>Category</Label>
            <TagGroup.List>
              {CATEGORIES.map((category) => (
                <TagGroup.Item
                  key={category.id}
                  id={category.id}
                  testID={`category-${category.id}`}
                >
                  {category.label}
                </TagGroup.Item>
              ))}
            </TagGroup.List>
          </TagGroup>
        )}
      </Field>
      <FieldError isInvalid={!!addItem.error}>{addItem.error?.message}</FieldError>
      <Button testID="add-item" onPress={submit}>
        Add
      </Button>
    </Sheet>
  );
}
