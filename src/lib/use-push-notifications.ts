import * as Notifications from "expo-notifications";
import { type Href, router } from "expo-router";
import { useEffect } from "react";

import { reportError } from "./monitoring";
import { syncPushToken } from "./push";

/** Opens the screen named by a tapped notification's `url`. */
function open(response: Notifications.NotificationResponse) {
  const url = response.notification.request.content.data?.url;
  // Only paths inside the app.
  if (typeof url === "string" && url.startsWith("/")) router.push(url as Href);
  Notifications.clearLastNotificationResponse();
}

/** Call from a component that's mounted while someone is signed in. */
export function usePushNotifications(isSignedIn: boolean) {
  useEffect(() => {
    if (!isSignedIn) return;
    syncPushToken().catch(reportError);

    // The notification that launched the app, if one did.
    const response = Notifications.getLastNotificationResponse();
    if (response) open(response);

    const subscription = Notifications.addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, [isSignedIn]);
}
