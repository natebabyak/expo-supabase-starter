import { Button, Typography } from "heroui-native";
import { Linking, View } from "react-native";

import { t } from "@/lib/i18n";
import { getStoreUrl } from "@/lib/links";

export function UpdateRequired() {
  const url = getStoreUrl();
  return (
    <View className="bg-background flex-1 items-center justify-center gap-4 p-6">
      <Typography.Heading type="h3">{t.update.title}</Typography.Heading>
      <Typography className="text-center">{t.update.body}</Typography>
      {url && <Button onPress={() => void Linking.openURL(url)}>{t.update.action}</Button>}
    </View>
  );
}
