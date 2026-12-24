import { getLocales } from "expo-localization";

import { en, type Strings } from "./locales/en";
import { es } from "./locales/es";

// To add a language, add it here and to "supportedLocales" in app.json. To ship
// English only, delete es.ts.
const languages: Record<string, Strings> = { en, es };

/** The strings in the device's language, or English. */
export const t: Strings = languages[getLocales()[0]?.languageCode ?? "en"] ?? en;
