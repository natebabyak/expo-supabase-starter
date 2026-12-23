# expo-supabase-starter

Comprehensive starter template for building native apps with Expo and Supabase.

## Features

- Shared grocery lists with invite codes and live updates
- Expo Router + HeroUI Native, with light and dark mode
- Supabase client + React Query
- Forms with Formisch, validated by Valibot schemas in `src/lib/schemas.ts`
- Sign in with Apple, Google, and email + password
- Supabase Auth emails sent through Resend
- Agent skills
- oxlint + oxfmt
- VS Code + Zed

## Getting Started

```bash
git clone https://github.com/natebabyak/expo-supabase-starter.git
cd expo-supabase-starter
```

```bash
bun install
```

```bash
cp .env.example .env.local
```

## Grocery lists

Anyone signed in can create a list and share its invite code. Items are grouped by category. Members can add, check off, and remove items, and see each other's changes live. Row Level Security limits each list to its members.

The schema is in `supabase/migrations`. To apply it to your hosted project:

```bash
bunx supabase link --project-ref <project-ref>
bunx supabase db push
```

For local development, run `bunx supabase start`. After changing the schema, regenerate the types:

```bash
bunx supabase gen types typescript --local --schema public > src/lib/database.types.ts
bunx oxfmt src/lib/database.types.ts
```

## Authentication

Apple and Google sign-in use native code, so you need a development build (`bunx expo run:ios` or `bunx expo run:android`), not Expo Go.

First, replace the `com.example.exposupabasestarter` bundle ID and package name in `app.json` with your own.

### Email and password

In the Supabase dashboard:

1. Under **Authentication > URL Configuration**, add `expo-supabase-starter://**` to the redirect URLs.
2. Make sure auth emails include the code. The Send Email hook below does. Without it, add `{{ .Token }}` to the **Confirm signup** and **Reset password** templates.

The app expects a 6-digit code. Links in the emails also work, on the device that requested them.

### Google

1. In the Google Cloud console, create three OAuth clients:
   - **Web**, with the redirect URI `https://<project-ref>.supabase.co/auth/v1/callback`
   - **iOS**, with your bundle ID
   - **Android**, with your package name and SHA-1 fingerprints (debug, upload, and Play App Signing)
2. Put the web and iOS client IDs in `.env.local`.
3. In `app.json`, replace `YOUR_IOS_CLIENT_ID` so `iosUrlScheme` is the reversed iOS client ID, then rebuild.
4. In the Supabase dashboard, enable the Google provider with the client IDs (web first, comma separated) and the web client secret.

### Apple

iOS uses the native sheet. Android uses OAuth in the browser.

1. In the Apple Developer portal, enable **Sign in with Apple** on your App ID.
2. For Android, also create a Services ID with the return URL `https://<project-ref>.supabase.co/auth/v1/callback`, and a signing key (`.p8`).
3. In the Supabase dashboard, enable the Apple provider. List the client IDs with the Services ID first, then the bundle ID. For Android, add the client secret generated from the key. It expires every 6 months.

For an iOS-only app, the bundle ID is the only Apple value you need.

### Local Supabase

`supabase/config.toml` reads the provider credentials from a root `.env` file:

```bash
SUPABASE_AUTH_EXTERNAL_APPLE_CLIENT_ID=
SUPABASE_AUTH_EXTERNAL_APPLE_SECRET=
SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID=
SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_SECRET=
```

## Auth emails with Resend

The `supabase/functions/send-email` Edge Function sends Supabase Auth emails through Resend. To turn it on:

1. Verify a sending domain and create an API key in Resend.
2. In the Supabase dashboard, open **Auth Hooks**, add a **Send Email** hook of type HTTPS that points to `https://<project-ref>.supabase.co/functions/v1/send-email`, and generate its secret.
3. Set the function secrets listed in `supabase/functions/.env.example`.
4. Deploy the function, then enable the hook.
