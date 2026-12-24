# Push notifications

The app asks for permission from Settings, saves the device's token in `push_tokens`, and removes it on log out.

## Set up

1. Link the project with `bunx eas-cli init`. Until then, Settings says notifications aren't set up.
2. Build for a physical device. iOS needs a paid Apple Developer account, and EAS creates the key when you first build.
3. For Android, [add FCM credentials](https://docs.expo.dev/push-notifications/fcm-credentials/).
4. Deploy the sender: `bunx supabase functions deploy send-push`.

## Send one

Only call this from your own server code, never from the app:

```bash
curl -X POST "$SUPABASE_URL/functions/v1/send-push" \
  -H "apikey: $SUPABASE_SECRET_KEY" \
  -d '{"userId": "<user id>", "title": "Hello", "body": "World", "url": "/settings"}'
```

`url` is the screen that opens when the notification is tapped.

Ask for permission at a moment when the user sees why, by calling `enablePush()` from `src/lib/push.ts`.
