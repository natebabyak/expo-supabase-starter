import add from "@expo/material-symbols/add.xml";
import { FloatingActionButton, Host, Icon } from "@expo/ui/jetpack-compose";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type AddButtonProps = { label: string; onPress: () => void };

// Android's bottom toolbar can only be centered, so this is a Material floating
// action button instead.
export function AddButton({ label, onPress }: AddButtonProps) {
  const insets = useSafeAreaInsets();

  return (
    <View className="absolute right-4" style={{ bottom: insets.bottom + 16 }}>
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
