# expo-supabase-starter

Comprehensive starter template for building native apps with Expo and Supabase.

## Features

- Expo Router + HeroUI Native, with light and dark mode
- Supabase client + React Query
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

## Auth emails with Resend

The `supabase/functions/send-email` Edge Function sends Supabase Auth emails through Resend. To turn it on:

1. Verify a sending domain and create an API key in Resend.
2. In the Supabase dashboard, open **Auth Hooks**, add a **Send Email** hook of type HTTPS that points to `https://<project-ref>.supabase.co/functions/v1/send-email`, and generate its secret.
3. Set the function secrets listed in `supabase/functions/.env.example`.
4. Deploy the function, then enable the hook.

To use links in emails, add `expo-supabase-starter://**` to the redirect URLs in your Supabase Auth settings and handle the link in the app. The 6-digit code in each email works without that.
