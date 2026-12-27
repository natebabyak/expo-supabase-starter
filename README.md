# expo-supabase-starter

A starter for getting an iOS and Android app into the stores quickly, built with Expo and Supabase. It has the parts every app needs. The home screen is empty, for you to fill.

## What's included

| Area          | Included                                                                       |
| ------------- | ------------------------------------------------------------------------------ |
| Sign-in       | Apple, Google, and emailed 6-digit codes. No passwords to reset                |
| Screens       | Onboarding, tabs, profile with photo, settings, light and dark themes          |
| Accounts      | Log out, in-app account deletion, Apple token revocation                       |
| Data          | Postgres with Row Level Security, Storage, offline reading                     |
| Notifications | Permission flow, device tokens, a function that sends, opening a screen on tap |
| Release       | Dev, preview and production variants, EAS build, submit and update workflows   |
| Operations    | Crash reports and analytics (Expo Observe), forced updates                     |
| Quality       | Typecheck, lint, format, app tests, database tests and CI                      |
| Languages     | English and Spanish                                                            |

Built with Expo Router, HeroUI Native, Uniwind, React Query, Formisch, and Valibot.

## Quick start

You need [Bun](https://bun.sh), Node.js 20 or later, [Docker](https://docs.docker.com/get-started/get-docker/), and Xcode (for iOS) or Android Studio (for Android). You don't need any accounts yet. Expo Go can't run this app.

1. Get the code and name your app. `setup` asks for the name and bundle ID, updates them everywhere, and creates `.env`. Skip the Supabase questions for now.

   ```bash
   git clone https://github.com/natebabyak/expo-supabase-starter.git my-app
   cd my-app
   bun install
   bun run setup
   ```

2. Start Supabase on your computer, and put the API URL and publishable key it prints in `.env`. On an Android emulator, use `10.0.2.2` in place of `127.0.0.1`.

   ```bash
   bunx supabase start
   ```

3. Build and open the app. After the first time, `bun run start` is enough until you change native code or `app.json`.

   ```bash
   bun run ios
   # or
   bun run android
   ```

4. Sign in with any email address. The code arrives at http://127.0.0.1:54324, and your data is at http://127.0.0.1:54323. The Apple and Google buttons need [setting up](#google-sign-in) first.

## Building your app

`AGENTS.md` tells coding agents such as Claude Code, Codex and Cursor how this project works. Open the folder in one, and ask for one feature at a time:

> I'm building an app that \<what it does, and for whom\>. Read the README, then suggest the tables and screens for a first version. Don't write code yet.

### Adding a feature

The profile shows the pattern:

1. **Table:** write it in `supabase/schemas`, like `profiles.sql`: Row Level Security, policies, and grants for only the columns the app writes. Then [create a migration](#changing-the-database).
2. **Data:** add React Query hooks in `src/lib`, like `profile.ts`. To show the data offline, add its query key to `SAVED` in `persistence.ts`.
3. **Form:** add a schema to `src/lib/schemas.ts`, and a screen like `src/app/edit-profile.tsx`.
4. **Screen:** start at `src/app/(tabs)/(home)/index.tsx`. Register new screens in `src/app/_layout.tsx`, inside the group for signed-in users. A screen outside every group opens for everyone.
5. **Text:** add it to every language in `src/lib/locales`.
6. **Access:** test who can read and change the rows in `supabase/tests/rls.test.sql`.

### Using AI or another paid API

Never put a secret key in the app or in an `EXPO_PUBLIC_` variable: anyone can read it. Call the API from an [Edge Function](https://supabase.com/docs/guides/functions) that checks who the user is, like `supabase/functions/delete-account`, and limit how often each user can call it. Keys go in `supabase/functions/.env` locally, and in `bunx supabase secrets set` for a hosted project.

### Making it yours

- **Colors:** override [HeroUI Native's theme variables](https://heroui.com/docs/native/getting-started/theming) in `global.css`.
- **Icon and splash screen:** replace the images in `assets/`, and rebuild.
- **Onboarding and copy:** every string is in `src/lib/locales`. To ship English only, delete `es.ts` and remove it from `src/lib/i18n.ts` and `app.json`.
- **Analytics:** `src/lib/monitoring.ts` is the only file that knows about Expo Observe. It needs `bunx eas-cli init` and records nothing in debug builds.
- **Forced updates:** add a row to the `app_versions` table (`ios` or `android`, and the minimum version). Older builds then show an update screen.

## Going online

You need a hosted Supabase project before anyone else can use the app. Create one in the [dashboard](https://supabase.com/dashboard), then:

```bash
bunx supabase login
bunx supabase link --project-ref <project-ref>
bunx supabase db push --remote
bunx supabase functions deploy
```

Without `--remote`, `db push` only updates the database on your computer.

1. Put the project URL and publishable key (dashboard > **Connect**) in `.env`, and restart the dev server.
2. Under **Authentication > URL Configuration**, add `<your-scheme>://**`, `<your-scheme>-dev://**` and `<your-scheme>-preview://**` to the redirect URLs. The scheme is in `app.json`.
3. Check that the project uses [JWT signing keys](https://supabase.com/docs/guides/auth/signing-keys), not the legacy JWT secret, or account deletion fails.

You can sign in now. Until you set up email below, the email has a link instead of a code: open it on the same device.

### Sending email

Supabase's built-in email service only delivers to your team, has a low rate limit, and doesn't let new free projects edit the emails. Before anyone else signs in:

1. Add your own service under **Authentication > Emails > SMTP Settings**. With [Resend](https://resend.com), verify a domain, create an API key, and use host `smtp.resend.com`, port `465`, username `resend`, and the key as the password.
2. Under **Authentication > Emails**, put the contents of `supabase/templates/code.html` in both the **Confirm signup** and **Magic link** templates.
3. Set the email OTP length to 6.

### Google sign-in

1. In the Google Cloud console, create three OAuth clients:
   - **Web**, with the redirect URI `https://<project-ref>.supabase.co/auth/v1/callback`
   - **iOS**, with your bundle ID
   - **Android**, with your package name and SHA-1 fingerprints (debug, upload, and Play App Signing)
2. Put the web and iOS client IDs in `.env`.
3. In the Supabase dashboard, enable the Google provider with the client IDs (web first, comma separated) and the web client secret.
4. Rebuild the app.

If you offer Google on iOS, set up Apple sign-in too: [Apple requires](https://developer.apple.com/app-store/review/guidelines/#login-services) a private alternative.

The `.dev` and `.preview` variants have their own bundle IDs, so each needs its own iOS and Android clients.

### Apple sign-in

iOS uses the native sheet. Android uses the browser.

1. In the Apple Developer portal, enable **Sign in with Apple** on your App ID (and the variant IDs).
2. For Android, also create a Services ID with the return URL `https://<project-ref>.supabase.co/auth/v1/callback`, and a signing key (`.p8`).
3. In the Supabase dashboard, enable the Apple provider. List the client IDs with the Services ID first, then the bundle IDs. For an iOS-only app, you only need the bundle IDs. For Android, add the client secret generated from the key. It expires every 6 months.
4. To revoke tokens when an account is deleted, which the App Store requires, fill in `supabase/functions/.env` from its example and run `bunx supabase secrets set --env-file supabase/functions/.env`.

For local Supabase, put the Apple and Google credentials in the `SUPABASE_AUTH_EXTERNAL_*` variables in `.env`.

## Releasing to the stores

New personal Google Play accounts have to [run a closed test](https://support.google.com/googleplay/android-developer/answer/14151465) with at least 12 testers for 14 days before they can publish, so start it early.

You need an [Apple Developer](https://developer.apple.com) account, a [Google Play](https://play.google.com/console) account, and an [Expo](https://expo.dev) account.

### One-time setup

```bash
bunx eas-cli login
bunx eas-cli init
bunx eas-cli update:configure
```

`init` adds the project ID to `app.json`. Push notifications, updates and Expo Observe all need it.

Cloud builds don't read your `.env`. Put the hosted project's `EXPO_PUBLIC_` values in `.env.production.local`, which git ignores, and push them. Do the same for `development` and `preview`:

```bash
bunx eas-cli env:push production --path .env.production.local
```

Use a separate Supabase project for production.

### Variants

`eas.json` sets `APP_VARIANT`, and `app.config.js` gives each variant its own name, bundle ID and URL scheme, so they install side by side.

| Profile                 | Bundle ID      | For                         |
| ----------------------- | -------------- | --------------------------- |
| `development`           | `<id>.dev`     | Development on your devices |
| `development-simulator` | `<id>.dev`     | Development on simulators   |
| `preview`               | `<id>.preview` | Testing by your team        |
| `production`            | `<id>`         | The stores                  |

```bash
bunx eas-cli build --profile development --platform ios
```

### Building and submitting

The first Android submission has to be uploaded by hand in Play Console. Then:

```bash
bunx eas-cli build --profile production --platform all
bunx eas-cli submit --profile production --platform ios
bunx eas-cli submit --profile production --platform android
```

### Workflows

Connect the GitHub repository to the project on expo.dev, then:

- `.eas/workflows/preview-update.yml` publishes each pull request to preview builds.
- `.eas/workflows/release.yml` is started by hand. It builds and submits when native code changed, and sends an over-the-air update otherwise:

  ```bash
  bunx eas-cli workflow:run .eas/workflows/release.yml
  ```

Run the first build of each platform yourself, so EAS can set up signing credentials.

### App review account

Reviewers can't read your email, so give them one account that takes a password:

1. In the Supabase dashboard, under **Authentication > Users**, add a user with a long random password and **Auto Confirm User** checked.
2. Set `EXPO_PUBLIC_REVIEW_EMAIL` to that address for the production environment.
3. Put the address and password in the review notes. On the code screen, the password goes in the **Code** field.

The password isn't in the app. Keep the account free of real data, and change the password after review.

### Before you submit

- [ ] Replace the icons and splash screen in `assets/`
- [ ] Replace the onboarding copy in `src/lib/locales`
- [ ] Publish a privacy policy and terms, and set `EXPO_PUBLIC_PRIVACY_URL` and `EXPO_PUBLIC_TERMS_URL`
- [ ] Set `EXPO_PUBLIC_SUPPORT_EMAIL`
- [ ] Set up your own SMTP server
- [ ] Set the Apple revocation secrets
- [ ] Fill in App Privacy (Apple) and Data safety (Google). The starter collects email, name, photo, a push token, and diagnostics
- [ ] Give Google Play a web address where users can request account deletion
- [ ] Take screenshots, and write the description and review notes
- [ ] After the first iOS release, set `EXPO_PUBLIC_IOS_APP_STORE_ID`

## Push notifications

The app asks for permission from Settings, saves the device's token in `push_tokens`, and removes it on log out.

### Set up

1. Link the project with `bunx eas-cli init`. Until then, Settings says notifications aren't set up.
2. Build for a physical device. iOS needs a paid Apple Developer account, and EAS creates the key when you first build.
3. For Android, [add FCM credentials](https://docs.expo.dev/push-notifications/fcm-credentials/).
4. Deploy the sender: `bunx supabase functions deploy send-push`.

### Send one

Only call this from your own server code, never from the app:

```bash
curl -X POST "$SUPABASE_URL/functions/v1/send-push" \
  -H "apikey: $SUPABASE_SECRET_KEY" \
  -d '{"userId": "<user id>", "title": "Hello", "body": "World", "url": "/settings"}'
```

`url` is the screen that opens when the notification is tapped.

Ask for permission at a moment when the user sees why, by calling `enablePush()` from `src/lib/push.ts`.

## Universal links

These let `https://your.domain/settings` open the app. Expo Router matches the path to a screen.

1. Set `EXPO_PUBLIC_LINK_DOMAIN` (just the domain) for each environment, and rebuild.
2. Serve `https://<domain>/.well-known/apple-app-site-association` as JSON:

   ```json
   {
     "applinks": {
       "details": [{ "appIDs": ["<TEAM_ID>.<bundle id>"], "components": [{ "/": "/*" }] }]
     }
   }
   ```

3. Serve `https://<domain>/.well-known/assetlinks.json`:

   ```json
   [
     {
       "relation": ["delegate_permission/common.handle_all_urls"],
       "target": {
         "namespace": "android_app",
         "package_name": "<package>",
         "sha256_cert_fingerprints": ["<SHA-256 from Play App Signing>"]
       }
     }
   ]
   ```

See the [Expo guides](https://docs.expo.dev/linking/overview/) to test them.

## Adding payments

The starter has no payments, because they need store products and another account before they work. Apple and Google require their in-app purchase systems for digital goods.

[RevenueCat](https://www.revenuecat.com) is the common choice with Expo. Follow [Expo's guide](https://docs.expo.dev/guides/in-app-purchases/), then fit it into the starter:

1. Install with `npx @expo/agent-cli install react-native-purchases react-native-purchases-ui`, and rebuild.
2. Identify the customer with the Supabase user ID, so purchases follow the account: call `Purchases.logIn(session.user.id)` after sign-in and `Purchases.logOut()` in `signOut()`.
3. If the server has to know who has paid, add a `subscriptions` table that users can only read, and fill it from a RevenueCat webhook in an Edge Function. Never let the app write it.
4. Add a **Restore purchases** button to Settings, which Apple requires.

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
   bunx supabase gen types typescript --schema public > src/lib/database.types.ts
   bunx oxfmt src/lib/database.types.ts
   ```

4. Apply it to your hosted project with `bunx supabase db push --remote`.

Put data changes (`insert`, `update`, `delete`), including new storage buckets, in a migration made with `bunx supabase migration new <name>`. Don't use `supabase db diff` or `db schema declarative generate`.

### Offline data

The profile is saved on the device for 7 days, unencrypted, and deleted on log out. Changes need a connection.

### The patched dependency

`patches/` removes one line of `expo-dev-launcher` that doesn't compile with Xcode 27.0. Delete the patch (and `patchedDependencies` in `package.json`) once a release builds without it.

## Troubleshooting

- **"Cannot find native module":** the package you added has native code. Run `bun run ios` or `bun run android` again.
- **A change to `.env` does nothing:** restart the dev server. Values in `.env.local` win over `.env`.
- **The app can't reach a local Supabase:** a phone has to be on the same Wi-Fi, with your computer's IP address in place of `127.0.0.1` in `.env`.
- **`permission denied` (42501):** add the action or column to the table's `grant` lines. Don't turn off Row Level Security.
- **A query returns nothing, but the rows exist:** no `select` policy matches the signed-in user.
- **`DEVELOPER_ERROR` from Google on Android:** the OAuth client needs the package name and SHA-1 fingerprint of the build you're running.
- **No Mac, or no Xcode or Android Studio:** build in the cloud with the [`development` profile](#variants), and start the dev server with `APP_VARIANT=development bun run start`. Builds for a physical iPhone need a paid Apple Developer account.

## License

[MIT No Attribution](LICENSE)
