import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import Storage from "expo-sqlite/kv-store";
import { Platform } from "react-native";

import { supabase } from "./supabase";

const TOKEN_KEY = "push-token";

// Show notifications that arrive while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const getProjectId = (): string | undefined =>
  Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;

/** Push needs a project linked with `eas init`, and a device that can get one. */
export const isPushAvailable = () => !!getProjectId() && (Platform.OS !== "ios" || Device.isDevice);

/** Saves this device's token, so the send-push function can reach it. */
async function saveToken() {
  const { data: token } = await Notifications.getExpoPushTokenAsync({
    projectId: getProjectId(),
  });
  await supabase.rpc("register_push_token", { push_token: token }).throwOnError();
  Storage.setItemSync(TOKEN_KEY, token);
}

/** Refreshes the token if notifications are already allowed. Never prompts. */
export async function syncPushToken() {
  if (!isPushAvailable()) return;
  const { granted } = await Notifications.getPermissionsAsync();
  if (granted) await saveToken();
}

/** Prompts for permission. Ask when it makes sense to the user, not on launch. */
export async function enablePush() {
  // Android shows the prompt only once a channel exists.
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "General",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const { granted } = await Notifications.requestPermissionsAsync();
  if (granted) await saveToken();
  return granted;
}

/** Stops notifications for this account on this device. Call before signing out. */
export async function removePushToken() {
  const token = Storage.getItemSync(TOKEN_KEY);
  if (!token) return;
  await supabase.from("push_tokens").delete().eq("token", token).throwOnError();
  Storage.removeItemSync(TOKEN_KEY);
}
