import { Button, Typography } from "heroui-native";
import { useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { t } from "@/lib/i18n";
import { useMarkInteractive } from "@/lib/monitoring";
import { finishOnboarding } from "@/lib/preferences";

/** Shown once, before the first sign-in. The pages are in lib/locales. */
export default function OnboardingScreen() {
  const [index, setIndex] = useState(0);
  const insets = useSafeAreaInsets();
  const { pages } = t.onboarding;
  const page = pages[index];
  const isLast = index === pages.length - 1;
  useMarkInteractive();

  return (
    <View
      className="bg-background flex-1 px-6"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom + 16 }}
    >
      <View className="flex-1 items-center justify-center gap-3">
        <Typography.Heading type="h2" className="text-center">
          {page.title}
        </Typography.Heading>
        <Typography className="text-muted text-center">{page.body}</Typography>
      </View>
      <View className="w-full max-w-md gap-2 self-center">
        <Button
          testID="onboarding-next"
          onPress={() => (isLast ? finishOnboarding() : setIndex(index + 1))}
        >
          {isLast ? t.onboarding.start : t.onboarding.next}
        </Button>
        <Button variant="ghost" isDisabled={isLast} onPress={finishOnboarding}>
          {t.onboarding.skip}
        </Button>
      </View>
    </View>
  );
}
