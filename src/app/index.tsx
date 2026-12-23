import { Link } from "expo-router";
import { Button, Typography } from "heroui-native";
import { View } from "react-native";

export default function HomeScreen() {
  return (
    <View className="bg-background flex-1 items-center justify-center gap-4 p-6">
      <Typography.Heading type="h1">Hello, World!</Typography.Heading>
      <Link href="/login" asChild>
        <Button>Log in</Button>
      </Link>
    </View>
  );
}
