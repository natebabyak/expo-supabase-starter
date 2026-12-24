import add from "@expo/material-symbols/add.xml";
import { FloatingActionButton, Host, Icon } from "@expo/ui/jetpack-compose";
import { View } from "react-native";

type AddButtonProps = { label: string; onPress: () => void };

// A Material floating action button, above the tab bar.
export function AddButton({ label, onPress }: AddButtonProps) {
  return (
    <View className="absolute right-4 bottom-4">
      <Host matchContents>
        <FloatingActionButton onClick={onPress}>
          <FloatingActionButton.Icon>
            <Icon source={add} contentDescription={label} />
          </FloatingActionButton.Icon>
        </FloatingActionButton>
      </Host>
    </View>
  );
}
