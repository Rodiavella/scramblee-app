import { Redirect } from "expo-router";

/**
 * The (auth) group had no screen matching its own root ("/") — only
 * login.tsx and register.tsx. A deep link that opens the app at "/"
 * (e.g. a fresh QR-code scan, before any in-app navigation) while
 * signed out resolves against this group and found nothing to match,
 * showing Expo Router's "Unmatched Route" screen instead of login.
 * The (app) side never hit this because (app)/(tabs)/index.tsx already
 * covers "/" for signed-in users.
 */
export default function AuthIndex() {
  return <Redirect href="/login" />;
}
