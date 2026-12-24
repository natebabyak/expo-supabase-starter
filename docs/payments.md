# Adding payments

The starter has no payments, because they need store products and another account before they work. Apple and Google require their in-app purchase systems for digital goods.

[RevenueCat](https://www.revenuecat.com) is the common choice with Expo. Follow [Expo's guide](https://docs.expo.dev/guides/in-app-purchases/), then fit it into the starter:

1. Install with `npx @expo/agent-cli install react-native-purchases react-native-purchases-ui`, and rebuild.
2. Identify the customer with the Supabase user ID, so purchases follow the account: call `Purchases.logIn(session.user.id)` after sign-in and `Purchases.logOut()` in `signOut()`.
3. If the server has to know who has paid, add a `subscriptions` table that users can only read, and fill it from a RevenueCat webhook in an Edge Function. Never let the app write it.
4. Add a **Restore purchases** button to Settings, which Apple requires.
