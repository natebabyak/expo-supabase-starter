// Crash reports and analytics. The rest of the app only uses this file, so to
// change providers (Sentry, PostHog, and so on), change it here.
import { Observe, useObserve } from "expo-observe";
import { useEffect } from "react";

/** Call once, before any screen mounts. */
export function setUpMonitoring() {
  Observe.configure({
    // Times each screen. Email addresses in route params stay on the device.
    integrations: { "expo-router": { filteredParams: ["email", "code"] } },
  });
}

/** For errors you catch. Uncaught ones are reported on their own. */
export function reportError(error: unknown) {
  if (__DEV__) console.warn(error);
  Observe.reportError(error);
}

/** Names look like "profile.saved". Don't put personal data in the attributes. */
export function logEvent(name: string, attributes?: Record<string, string | number | boolean>) {
  Observe.logEvent(name, { attributes });
}

/**
 * Records that the screen is ready to use, for startup timing. Call it in every
 * screen the app can open on.
 */
export function useMarkInteractive() {
  const { markInteractive } = useObserve();
  useEffect(() => {
    markInteractive();
  }, [markInteractive]);
}
