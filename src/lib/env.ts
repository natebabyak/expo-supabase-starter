import * as v from "valibot";

const required = (name: string) => `${name} is missing. Copy .env.example to .env and set it.`;

const EnvSchema = v.object({
  supabaseUrl: v.pipe(
    v.string(required("EXPO_PUBLIC_SUPABASE_URL")),
    v.url("EXPO_PUBLIC_SUPABASE_URL is not a URL."),
  ),
  supabasePublishableKey: v.pipe(
    v.string(required("EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY")),
    v.nonEmpty(required("EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY")),
  ),
  // Only needed for Google sign-in.
  googleWebClientId: v.optional(v.string()),
  googleIosClientId: v.optional(v.string()),
  // Everything below is optional, and its feature stays hidden until it's set.
  reviewEmail: v.optional(v.string()),
  privacyUrl: v.optional(v.string()),
  termsUrl: v.optional(v.string()),
  supportEmail: v.optional(v.string()),
  iosAppStoreId: v.optional(v.string()),
});

// Expo only inlines variables that are written out in full like this.
export const env = v.parse(EnvSchema, {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
  supabasePublishableKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  googleWebClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || undefined,
  googleIosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || undefined,
  reviewEmail: process.env.EXPO_PUBLIC_REVIEW_EMAIL || undefined,
  privacyUrl: process.env.EXPO_PUBLIC_PRIVACY_URL || undefined,
  termsUrl: process.env.EXPO_PUBLIC_TERMS_URL || undefined,
  supportEmail: process.env.EXPO_PUBLIC_SUPPORT_EMAIL || undefined,
  iosAppStoreId: process.env.EXPO_PUBLIC_IOS_APP_STORE_ID || undefined,
});
