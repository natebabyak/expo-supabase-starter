import { Typography } from "heroui-native";
import type { PropsWithChildren } from "react";
import { View } from "react-native";

/** Content of a form sheet. The title is here because Android sheets have no header. */
export function Sheet({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <View className="bg-background gap-4 p-6 pb-10">
      <Typography.Heading type="h3">{title}</Typography.Heading>
      {children}
    </View>
  );
}
