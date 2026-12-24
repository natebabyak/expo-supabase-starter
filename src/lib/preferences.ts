// Settings that belong to the device, not the account.
import Storage from "expo-sqlite/kv-store";
import { useSyncExternalStore } from "react";
import { Uniwind } from "uniwind";

export type Theme = "system" | "light" | "dark";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function save(key: string, value: string) {
  Storage.setItemSync(key, value);
  listeners.forEach((listener) => listener());
}

const getTheme = () => (Storage.getItemSync("theme") ?? "system") as Theme;
const getHasOnboarded = () => Storage.getItemSync("has-onboarded") === "true";

export const useTheme = () => useSyncExternalStore(subscribe, getTheme);
export const useHasOnboarded = () => useSyncExternalStore(subscribe, getHasOnboarded);

export function setTheme(theme: Theme) {
  Uniwind.setTheme(theme);
  save("theme", theme);
}

/** Applies the saved theme when the app starts. */
export function restoreTheme() {
  Uniwind.setTheme(getTheme());
}

export function finishOnboarding() {
  save("has-onboarded", "true");
}
