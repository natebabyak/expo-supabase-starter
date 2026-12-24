import { onlineManager } from "@tanstack/react-query";
import { Typography } from "heroui-native";
import { useSyncExternalStore } from "react";

import { t } from "@/lib/i18n";

const subscribe = (listener: () => void) => onlineManager.subscribe(listener);

export function OfflineBanner() {
  const isOnline = useSyncExternalStore(subscribe, () => onlineManager.isOnline());
  if (isOnline) return null;
  return <Typography className="text-muted pb-3 text-center">{t.common.offline}</Typography>;
}
