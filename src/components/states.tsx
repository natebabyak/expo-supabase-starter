// What a screen shows when it has no content.
import { Spinner, Typography } from "heroui-native";
import { View } from "react-native";

export function Loading() {
  return <Spinner className="self-center p-6" />;
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <View className="items-center gap-1 p-6">
      <Typography className="text-center">{title}</Typography>
      {hint && <Typography className="text-muted text-center">{hint}</Typography>}
    </View>
  );
}
