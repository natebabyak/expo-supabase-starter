import { ControlField, Label } from "heroui-native";

import { SwipeableRow } from "@/components/swipeable-row";
import type { Item } from "@/lib/lists";

type ItemRowProps = { item: Item; onToggle: () => void; onDelete: () => void };

export function ItemRow({ item, onToggle, onDelete }: ItemRowProps) {
  return (
    <SwipeableRow rowKey={item.id} actionLabel="Delete" onAction={onDelete}>
      <ControlField
        testID="item-toggle"
        className="px-4 py-4"
        isSelected={item.is_checked}
        onSelectedChange={onToggle}
        // Screen readers can't swipe the row, so offer the action to them too.
        accessibilityActions={[{ name: "delete", label: "Delete" }]}
        onAccessibilityAction={(event) => {
          if (event.nativeEvent.actionName === "delete") onDelete();
        }}
      >
        <ControlField.Indicator variant="checkbox" />
        <Label className="flex-1">
          <Label.Text className={item.is_checked ? "text-muted line-through" : undefined}>
            {item.name}
          </Label.Text>
        </Label>
      </ControlField>
    </SwipeableRow>
  );
}
