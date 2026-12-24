# expo-supabase-starter

A starter for getting an iOS and Android app into the stores quickly, built with Expo and Supabase. The example feature is private notes: replace it with your own.

## What's included

| Area          | Included                                                                               |
| ------------- | -------------------------------------------------------------------------------------- |
| Sign-in       | Apple, Google, and emailed 6-digit codes. No passwords to reset                        |
| Screens       | Onboarding, tabs, list and editor, profile with photo, settings, light and dark themes |
| Accounts      | Log out, in-app account deletion, Apple token revocation                               |
| Data          | Postgres with Row Level Security, Storage, offline reading                             |
| Notifications | Permission flow, device tokens, a function that sends, opening a screen on tap         |
| Release       | Dev, preview and production variants, EAS build, submit and update workflows           |
| Operations    | Crash reports and analytics (Expo Observe), forced updates                             |
| Quality       | Typecheck, lint, format, app tests, database tests and CI                              |
| Languages     | English and Spanish                                                                    |

Built with Expo Router, HeroUI Native, Uniwind, React Query, Formisch, and Valibot.

## Requirements

- [Bun](https://bun.sh) and Node.js 20 or later
- Xcode (for iOS) or Android Studio (for Android). Expo Go can't run this app.
- A [Supabase](https://supabase.com) project, or Docker to run Supabase locally

## Setup

### 1. Get the code and name your app

```bash
git clone https://github.com/natebabyak/expo-supabase-starter.git
cd expo-supabase-starter
bun install
bun run setup
```

`setup` asks for the app's name and bundle ID, updates them everywhere, and creates `.env`. The icons and splash screen in `assets/` are still yours to replace.

### 2. Connect Supabase

For a hosted project, create one in the [dashboard](https://supabase.com/dashboard), then:

```bash
bunx supabase login
bunx supabase link --project-ref <project-ref>
bunx supabase db push
bunx supabase functions deploy
```

Put the project URL and publishable key (dashboard > **Connect**) in `.env`. In the dashboard:

- The project must use [JWT signing keys](https://supabase.com/docs/guides/auth/signing-keys), not the legacy JWT secret, or account deletion fails.
- Under **Authentication > URL Configuration**, add `<your-scheme>://**`, `<your-scheme>-dev://**` and `<your-scheme>-preview://**`.
- Under **Authentication > Emails**, put the contents of `supabase/templates/code.html` in both the **Confirm signup** and **Magic link** templates. The app asks for the code, so the emails have to show it.
- Set the email OTP length to 6.

To run Supabase locally instead:

```bash
bunx supabase start
```

Put the API URL and publishable key it prints in `.env`. On an Android emulator, use `10.0.2.2` in place of `127.0.0.1`. Emails sent locally appear at http://127.0.0.1:54324.

### 3. Run the app

```bash
bun run ios
# or
bun run android
```

This builds a development build and starts the dev server. After that, `bun run start` is enough until you change native code or `app.json`.

Email sign-in works now. The sections below set up the rest.

## Sending email

Supabase's built-in email service only delivers to your team and has a low rate limit. Before launch, add your own under **Authentication > Emails > SMTP Settings**. With [Resend](https://resend.com), verify a domain, create an API key, and use host `smtp.resend.com`, port `465`, username `resend`, and the key as the password.

## Google sign-in

1. In the Google Cloud console, create three OAuth clients:
   - **Web**, with the redirect URI `https://<project-ref>.supabase.co/auth/v1/callback`
   - **iOS**, with your bundle ID
   - **Android**, with your package name and SHA-1 fingerprints (debug, upload, and Play App Signing)
2. Put the web and iOS client IDs in `.env`.
3. In the Supabase dashboard, enable the Google provider with the client IDs (web first, comma separated) and the web client secret.
4. Rebuild the app.

The `.dev` and `.preview` variants have their own bundle IDs, so each needs its own iOS and Android clients.

## Apple sign-in

iOS uses the native sheet. Android uses the browser.

1. In the Apple Developer portal, enable **Sign in with Apple** on your App ID (and the variant IDs).
2. For Android, also create a Services ID with the return URL `https://<project-ref>.supabase.co/auth/v1/callback`, and a signing key (`.p8`).
3. In the Supabase dashboard, enable the Apple provider. List the client IDs with the Services ID first, then the bundle IDs. For an iOS-only app, you only need the bundle IDs. For Android, add the client secret generated from the key. It expires every 6 months.
4. To revoke tokens when an account is deleted, which the App Store requires, fill in `supabase/functions/.env` from its example and run `bunx supabase secrets set --env-file supabase/functions/.env`.

For local Supabase, put the Apple and Google credentials in the `SUPABASE_AUTH_EXTERNAL_*` variables in `.env`.

## Guides

- [Releasing to the stores](docs/release.md): builds, variants, updates, app review
- [Push notifications](docs/push-notifications.md)
- [Universal links](docs/universal-links.md)
- [Adding payments](docs/payments.md)

## Making it yours

- **Data:** copy `supabase/schemas/notes.sql`, `src/lib/notes.ts`, and the two screens that use it.
- **Onboarding and copy:** every string is in `src/lib/locales`. To ship English only, delete `es.ts` and remove it from `src/lib/i18n.ts` and `app.json`.
- **Analytics:** `src/lib/monitoring.ts` is the only file that knows about Expo Observe. It needs `bunx eas-cli init` and records nothing in debug builds.
- **Forced updates:** add a row to the `app_versions` table (`ios` or `android`, and the minimum version). Older builds then show an update screen.

## Development

| Command                 | Does                                             |
| ----------------------- | ------------------------------------------------ |
| `bun run typecheck`     | Checks types                                     |
| `bun run lint`          | Lints with oxlint                                |
| `bun run format`        | Formats with oxfmt                               |
| `bun run test`          | Runs the app tests                               |
| `bunx supabase test db` | Runs the database tests (needs `supabase start`) |

CI runs these on pull requests and pushes to `main`, and typechecks the Edge Functions.

| Path                  | Contents                              |
| --------------------- | ------------------------------------- |
| `src/app`             | Screens (Expo Router)                 |
| `src/components`      | Shared components                     |
| `src/lib`             | Supabase client, auth, data, settings |
| `supabase/schemas`    | Database schema                       |
| `supabase/migrations` | Migrations                            |
| `supabase/functions`  | Edge Functions                        |
| `supabase/tests`      | Database tests                        |
| `.eas/workflows`      | Release and preview workflows         |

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

Put data changes (`insert`, `update`, `delete`), including new storage buckets, in a migration made with `bunx supabase migration new <name>`. Don't use `supabase db diff` or `db schema declarative generate`.

### Offline data

Loaded notes and the profile are saved on the device for 7 days, unencrypted, and deleted on log out. Changes need a connection.

### The patched dependency

`patches/` removes one line of `expo-dev-launcher` that doesn't compile with Xcode 27.0. Delete the patch (and `patchedDependencies` in `package.json`) once a release builds without it.

## License

[MIT No Attribution](LICENSE)
