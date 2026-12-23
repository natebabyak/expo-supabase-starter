import { Stack } from "expo-router";

type AddButtonProps = { label: string; onPress: () => void };

/** The native plus button at the bottom right. Android has its own file. */
export function AddButton({ label, onPress }: AddButtonProps) {
  return (
    <Stack.Toolbar>
      {/* A spacer without a width pushes the button to the right. */}
      <Stack.Toolbar.Spacer />
      <Stack.Toolbar.Button icon="plus" accessibilityLabel={label} onPress={onPress} />
    </Stack.Toolbar>
  );
}
