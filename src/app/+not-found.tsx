import { Link, Stack } from "expo-router";
import { Button, Typography } from "heroui-native";
import { View } from "react-native";

import { t } from "@/lib/i18n";

export default function NotFoundScreen() {
  return (
    <View className="bg-background flex-1 items-center justify-center gap-4 p-6">
      <Stack.Screen options={{ title: t.notFound.title }} />
      <Typography>{t.notFound.body}</Typography>
      <Link href="/" replace asChild>
        <Button>{t.notFound.home}</Button>
      </Link>
    </View>
  );
}
