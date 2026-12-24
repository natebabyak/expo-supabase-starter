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
});

// Expo only inlines variables that are written out in full like this.
export const env = v.parse(EnvSchema, {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
  supabasePublishableKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  googleWebClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || undefined,
  googleIosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || undefined,
});
