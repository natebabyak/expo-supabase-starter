import * as Application from "expo-application";
import * as WebBrowser from "expo-web-browser";
import { Linking, Platform } from "react-native";

import { env } from "./env";

/** Null until the app is in a store: iOS needs EXPO_PUBLIC_IOS_APP_STORE_ID. */
export function getStoreUrl() {
  if (Platform.OS === "android") {
    return `https://play.google.com/store/apps/details?id=${Application.applicationId}`;
  }
  return env.iosAppStoreId ? `https://apps.apple.com/app/id${env.iosAppStoreId}` : null;
}

/** A button may not call the in-app rating prompt, so this opens the store. */
export function rateApp() {
  const url = getStoreUrl();
  if (!url) return;
  void Linking.openURL(Platform.OS === "ios" ? `${url}?action=write-review` : url);
}

export function openPage(url: string) {
  void WebBrowser.openBrowserAsync(url);
}

export function contactSupport() {
  void Linking.openURL(`mailto:${env.supportEmail}`);
}
