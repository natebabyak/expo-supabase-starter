# Releasing to the stores

You need an [Apple Developer](https://developer.apple.com) account, a [Google Play](https://play.google.com/console) account, and an [Expo](https://expo.dev) account.

## One-time setup

```bash
bunx eas-cli login
bunx eas-cli init
bunx eas-cli update:configure
```

`init` adds the project ID to `app.json`. Push notifications, updates and Expo Observe all need it.

Set the variables from `.env` for each environment (`development`, `preview`, `production`). Cloud builds don't read your `.env`:

```bash
bunx eas-cli env:create --environment production --name EXPO_PUBLIC_SUPABASE_URL --value <url> --visibility plaintext
```

Use a separate Supabase project for production.

## Variants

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

## Building and submitting

The first Android submission has to be uploaded by hand in Play Console. Then:

```bash
bunx eas-cli build --profile production --platform all
bunx eas-cli submit --profile production --platform ios
bunx eas-cli submit --profile production --platform android
```

## Workflows

Connect the GitHub repository to the project on expo.dev, then:

- `.eas/workflows/preview-update.yml` publishes each pull request to preview builds.
- `.eas/workflows/release.yml` is started by hand. It builds and submits when native code changed, and sends an over-the-air update otherwise:

  ```bash
  bunx eas-cli workflow:run .eas/workflows/release.yml
  ```

Run the first build of each platform yourself, so EAS can set up signing credentials.

## App review account

Reviewers can't read your email, so give them one account that takes a password:

1. In the Supabase dashboard, under **Authentication > Users**, add a user with a long random password and **Auto Confirm User** checked.
2. Set `EXPO_PUBLIC_REVIEW_EMAIL` to that address for the production environment.
3. Put the address and password in the review notes. On the code screen, the password goes in the **Code** field.

The password isn't in the app. Keep the account free of real data, and change the password after review.

## Before you submit

- [ ] Replace the icons and splash screen in `assets/`
- [ ] Replace the onboarding copy in `src/lib/locales`
- [ ] Publish a privacy policy and terms, and set `EXPO_PUBLIC_PRIVACY_URL` and `EXPO_PUBLIC_TERMS_URL`
- [ ] Set `EXPO_PUBLIC_SUPPORT_EMAIL`
- [ ] Set up your own SMTP server
- [ ] Set the Apple revocation secrets (see the README)
- [ ] Fill in App Privacy (Apple) and Data safety (Google). The starter collects email, name, photo, user content, a push token, and diagnostics
- [ ] Give Google Play a web address where users can request account deletion
- [ ] Take screenshots, and write the description and review notes
- [ ] After the first iOS release, set `EXPO_PUBLIC_IOS_APP_STORE_ID`
