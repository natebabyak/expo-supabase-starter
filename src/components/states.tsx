// What a screen shows when it has no content.
import { Button, Spinner, Typography } from "heroui-native";
import { View } from "react-native";

import { t } from "@/lib/i18n";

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

export function ErrorMessage({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <View accessibilityRole="alert" className="items-center gap-2 p-4">
      <Typography className="text-danger text-center">{error.message}</Typography>
      {onRetry && (
        <Button variant="ghost" onPress={onRetry}>
          {t.common.tryAgain}
        </Button>
      )}
    </View>
  );
}
