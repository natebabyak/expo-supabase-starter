import { Button, Typography } from "heroui-native";
import { View } from "react-native";

import { signOut } from "@/lib/auth";
import { useAction } from "@/lib/use-action";
import { useAuth } from "@/providers/auth-provider";

export default function HomeScreen() {
  const { session } = useAuth();
  const { run, isPending, error } = useAction();

  return (
    <View className="bg-background flex-1 items-center justify-center gap-4 p-6">
      <Typography.Heading type="h1">Hello, World!</Typography.Heading>
      <Typography>{session?.user.email}</Typography>
      {error && <Typography className="text-danger">{error}</Typography>}
      <Button isDisabled={isPending} onPress={() => run(signOut)}>
        Log out
      </Button>
    </View>
  );
}
