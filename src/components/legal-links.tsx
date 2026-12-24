import { Button } from "heroui-native";
import { View } from "react-native";

import { env } from "@/lib/env";
import { t } from "@/lib/i18n";
import { openPage } from "@/lib/links";

/** The privacy policy and terms, once their URLs are set. */
export function LegalLinks() {
  const links = [
    { label: t.settings.privacy, url: env.privacyUrl },
    { label: t.settings.terms, url: env.termsUrl },
  ];
  return (
    <View className="flex-row justify-center gap-2">
      {links.map(
        ({ label, url }) =>
          url && (
            <Button key={label} size="sm" variant="ghost" onPress={() => openPage(url)}>
              {label}
            </Button>
          ),
      )}
    </View>
  );
}
