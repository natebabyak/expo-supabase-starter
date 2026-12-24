# expo-supabase-starter

A starter for iOS and Android apps built with Expo and Supabase. The example app is a shared grocery list.

It includes:

- Sign-in with Apple, Google, or email and password, password reset, and account deletion
- Lists shared by invite code, with live updates and Row Level Security
- Offline reading, and offline changes to items that sync later
- Expo Router, HeroUI Native, React Query, Formisch, and Valibot
- Database schemas, Edge Functions, tests, and CI

## Requirements

- [Bun](https://bun.sh) and Node.js 20 or later
- Xcode (for iOS) or Android Studio (for Android). Expo Go can't run this app.
- A [Supabase](https://supabase.com) project, or Docker to run Supabase locally

## Setup

### 1. Get the code

```bash
git clone https://github.com/natebabyak/expo-supabase-starter.git
cd expo-supabase-starter
bun install
cp .env.example .env
```

### 2. Name your app

| File                   | Change                                                              |
| ---------------------- | ------------------------------------------------------------------- |
| `app.json`             | `name`, `slug`, `scheme`, `ios.bundleIdentifier`, `android.package` |
| `supabase/config.toml` | `project_id`, and the scheme in `additional_redirect_urls`          |
| `package.json`         | `name`                                                              |

### 3. Connect Supabase

For a hosted project, create one in the [dashboard](https://supabase.com/dashboard), then:

```bash
bunx supabase login
bunx supabase link --project-ref <project-ref>
bunx supabase db push
bunx supabase functions deploy delete-account
```

Put the project URL and publishable key (dashboard > **Connect**) in `.env`. Under **Authentication > URL Configuration**, add `<your-scheme>://**` to the redirect URLs. The project must use [JWT signing keys](https://supabase.com/docs/guides/auth/signing-keys), not the legacy JWT secret, or account deletion fails.

To run Supabase locally instead:

```bash
bunx supabase start
```

Put the API URL and publishable key it prints in `.env`. On an Android emulator, use `10.0.2.2` in place of `127.0.0.1`. Emails sent locally appear at http://127.0.0.1:54324.

### 4. Run the app

```bash
bun run ios
# or
bun run android
```

This builds a development build and starts the dev server. After that, `bun run start` is enough until you change native code or `app.json`.

Email and password sign-in works now. The sections below set up the rest.

## Google sign-in

1. In the Google Cloud console, create three OAuth clients:
   - **Web**, with the redirect URI `https://<project-ref>.supabase.co/auth/v1/callback`
   - **iOS**, with your bundle ID
   - **Android**, with your package name and SHA-1 fingerprints (debug, upload, and Play App Signing)
2. Put the web and iOS client IDs in `.env`.
3. In the Supabase dashboard, enable the Google provider with both client IDs (web first, comma separated) and the web client secret.
4. Rebuild the app. `app.config.js` sets the iOS URL scheme from the client ID.

## Apple sign-in

iOS uses the native sheet. Android uses the browser.

1. In the Apple Developer portal, enable **Sign in with Apple** on your App ID.
2. For Android, also create a Services ID with the return URL `https://<project-ref>.supabase.co/auth/v1/callback`, and a signing key (`.p8`).
3. In the Supabase dashboard, enable the Apple provider. List the client IDs with the Services ID first, then the bundle ID. For an iOS-only app, you only need the bundle ID. For Android, add the client secret generated from the key. It expires every 6 months.

Before releasing on the App Store, add [Apple token revocation](https://developer.apple.com/documentation/technotes/tn3194-handling-account-deletions-and-revoking-tokens-for-sign-in-with-apple) to the `delete-account` function. It isn't included.

For local Supabase, put the Apple and Google credentials in the `SUPABASE_AUTH_EXTERNAL_*` variables in `.env`.

## Email

Supabase's built-in email service only delivers to your team and has a low rate limit. To send auth emails through [Resend](https://resend.com):

1. Verify a domain in Resend and create an API key.
2. In the Supabase dashboard, under **Auth Hooks**, add a **Send Email** HTTPS hook pointing to `https://<project-ref>.supabase.co/functions/v1/send-email`, and generate its secret.
3. Copy `supabase/functions/.env.example` to `supabase/functions/.env` and fill it in.
4. Upload the secrets and deploy, then enable the hook:

   ```bash
   bunx supabase secrets set --env-file supabase/functions/.env
   bunx supabase functions deploy send-email
   ```

Without the hook, add `{{ .Token }}` to the **Confirm signup** and **Reset password** email templates, because the app asks for the 6-digit code.

## Development

| Command                 | Does                                             |
| ----------------------- | ------------------------------------------------ |
| `bun run typecheck`     | Checks types                                     |
| `bun run lint`          | Lints with oxlint                                |
| `bun run format`        | Formats with oxfmt                               |
| `bun run test`          | Runs the app tests                               |
| `bunx supabase test db` | Runs the database tests (needs `supabase start`) |

CI runs these on pull requests and pushes to `main`, and typechecks the Edge Functions.

| Path                  | Contents                             |
| --------------------- | ------------------------------------ |
| `src/app`             | Screens (Expo Router)                |
| `src/components`      | Shared components                    |
| `src/lib`             | Supabase client, auth, data, and env |
| `supabase/schemas`    | Database schema                      |
| `supabase/migrations` | Generated migrations                 |
| `supabase/functions`  | Edge Functions                       |
| `supabase/tests`      | Database tests                       |

### Changing the database

The files in `supabase/schemas` are [declarative schemas](https://supabase.com/docs/guides/local-development/declarative-database-schemas). This needs Docker.

1. Edit them. Add new columns at the end of a `create table`.
2. Generate a migration and review it:

   ```bash
   bunx supabase db schema declarative sync -f <name> --no-apply
   ```

3. Apply it locally and update the types:

   ```bash
   bunx supabase migration up
   bunx supabase gen types typescript --local --schema public > src/lib/database.types.ts
   bunx oxfmt src/lib/database.types.ts
   ```

4. Apply it to your hosted project with `bunx supabase db push`.

Put data changes (`insert`, `update`, `delete`) in a migration made with `bunx supabase migration new <name>`. Don't use `supabase db diff` or `db schema declarative generate`.

### Offline data

Loaded lists and items are saved on the device for 7 days, unencrypted, and deleted on log out along with unsent changes. Adding, checking off, and removing items works offline. Creating, joining, and leaving lists doesn't. See `src/lib/persistence.ts`.

## License

[MIT No Attribution](LICENSE)
