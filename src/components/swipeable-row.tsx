import { Button } from "heroui-native";
import { type PropsWithChildren, useLayoutEffect, useRef } from "react";
import { View } from "react-native";
import Swipeable, { type SwipeableMethods } from "react-native-gesture-handler/ReanimatedSwipeable";

type SwipeableRowProps = PropsWithChildren<{
  /** Identifies what the row shows. */
  rowKey: string;
  actionLabel: string;
  onAction: () => void;
  /** Rounds the action to match a card, with a gap between them. */
  isCard?: boolean;
}>;

/** A list row with a destructive action behind it. */
export function SwipeableRow({
  rowKey,
  actionLabel,
  onAction,
  isCard,
  children,
}: SwipeableRowProps) {
  const swipeable = useRef<SwipeableMethods>(null);

  // FlashList reuses rows, so close one that now shows something else.
  useLayoutEffect(() => {
    swipeable.current?.reset();
  }, [rowKey]);

  return (
    <Swipeable
      ref={swipeable}
      friction={2}
      rightThreshold={40}
      overshootRight={false}
      renderRightActions={(_progress, _translation, methods) => (
        // A card's action is inset, so none of it shows around the card's corners.
        <View className={isCard ? "py-1 pr-1 pl-3" : undefined}>
          <Button
            variant="danger"
            className={isCard ? "h-full rounded-3xl" : "h-full rounded-none"}
            onPress={() => {
              methods.close();
              onAction();
            }}
          >
            {actionLabel}
          </Button>
        </View>
      )}
    >
      {/* Opaque, so the action stays hidden until the row moves. */}
      <View className={isCard ? undefined : "bg-background"}>{children}</View>
    </Swipeable>
  );
}
