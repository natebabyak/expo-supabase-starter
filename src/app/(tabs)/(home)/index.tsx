import { ScrollView } from "react-native";

import { Empty } from "@/components/states";
import { t } from "@/lib/i18n";
import { useMarkInteractive } from "@/lib/monitoring";

export default function HomeScreen() {
  useMarkInteractive();

  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerClassName="p-4"
    >
      <Empty title={t.home.title} hint={t.home.hint} />
    </ScrollView>
  );
}
