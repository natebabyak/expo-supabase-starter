import { Link, Stack } from "expo-router";
import { Button, Typography } from "heroui-native";
import { View } from "react-native";

export default function NotFoundScreen() {
  return (
    <View className="bg-background flex-1 items-center justify-center gap-4 p-6">
      <Stack.Screen options={{ title: "Not found" }} />
      <Typography>This screen doesn't exist.</Typography>
      <Link href="/" replace asChild>
        <Button>Go home</Button>
      </Link>
    </View>
  );
}
