import { Stack } from "expo-router";

type AddButtonProps = { label: string; onPress: () => void };

/** A plus button in the header. Android has its own file. */
export function AddButton({ label, onPress }: AddButtonProps) {
  return (
    <Stack.Toolbar placement="right">
      <Stack.Toolbar.Button icon="plus" accessibilityLabel={label} onPress={onPress} />
    </Stack.Toolbar>
  );
}
