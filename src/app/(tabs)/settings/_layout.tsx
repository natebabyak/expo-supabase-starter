import { Stack } from "expo-router";

import { t } from "@/lib/i18n";

export default function SettingsLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: t.settings.tab }} />
    </Stack>
  );
}
