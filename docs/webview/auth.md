# Authentication in the WebView shells

Status: web auth is planned (email + password, passkeys, roles `user`/`admin`, built on Better Auth).
Nothing below is implemented in the shells yet.

## Session cookies

- The session is an `HttpOnly`, `Secure`, `SameSite=Lax` cookie set by the app's own origin
  (`/api/auth/*` is proxied by Next.js to Express). It is first-party, so WKWebView's third-party cookie
  blocking does not affect it.
- **iOS:** use the default persistent `WKWebsiteDataStore` so the session survives app restarts. Do not use
  `.nonPersistent()`.
- **Android:** `CookieManager` persists cookies, but writes are asynchronous; call `CookieManager.flush()`
  when the app goes to the background so a fresh session is not lost if the process is killed.
- If the shell ever needs the session for native API calls, read it from the WebView cookie store; never
  ask the web page to hand the cookie over (it is `HttpOnly` on purpose).

## Passkeys (WebAuthn)

The web uses the standard WebAuthn browser API (`navigator.credentials`). The relying party ID (RP ID) is
the production domain; passkeys created on the web are bound to it.

- **iOS (WKWebView):** WebAuthn works only if the app has the Associated Domains entitlement
  `webcredentials:<domain>` and the site serves `/.well-known/apple-app-site-association` listing the
  app's `<TeamID>.<BundleID>` under `webcredentials`. The web app must serve that file (Next.js route or
  static file) once the bundle ID is known.
- **Android (System WebView):** WebAuthn in WebView is newer and depends on the WebView version on the
  device. Needs `androidx.webkit` with WebAuthn support enabled for the WebView
  (`WebSettingsCompat.setWebAuthenticationSupport`) and `/.well-known/assetlinks.json` on the domain with
  the app's package name and signing certificate SHA-256 fingerprints. If support is unreliable, the
  fallback is a native bridge message that runs Credential Manager natively and returns the WebAuthn
  response to the page.
- **Web side contract:** passkey buttons are shown only when
  `window.PublicKeyCredential` exists. Inside a shell without working WebAuthn, the user still signs in with
  email + password, so the shell is never blocked.
- **Never change the RP ID** after launch: existing passkeys would stop working.

### What the web app does (implemented)

- **Feature detection:** `src/lib/platform/passkey.ts`. The "Sign in with a passkey" and "Add a
  passkey" buttons render only when `window.PublicKeyCredential` exists; otherwise the profile says
  passkeys are not supported on this device.
- **Autofill (conditional UI):** the sign-in email field has `autocomplete="email webauthn"`, and
  the page starts a background WebAuthn request when
  `PublicKeyCredential.isConditionalMediationAvailable()` resolves to true. WebViews often lack
  this method or return false; the page then simply skips autofill. If a shell implements passkeys
  through a native bridge instead, it should also report autofill as unavailable.
- **One request at a time:** the server keeps one WebAuthn challenge per browser. Before the
  passkey button starts a request, the page cancels the background autofill request
  (`cancelPasskeyRequest()` in `src/lib/api/auth.ts`). A native bridge implementation must keep the
  same rule: never run two passkey ceremonies in parallel.
- **Adding a passkey needs a recent sign-in** (Better Auth's fresh session, 1 day by default).
  Shells that keep a session alive for weeks will see "sign out and sign in again before adding a
  passkey"; that is intended.

## Saved and generated passwords

- The sign-up and reset forms mark the new password with `autocomplete="new-password"` and Safari's
  `passwordrules`; the email field is `autocomplete="email"` (with `webauthn` on sign-in). Browsers use this to suggest a
  strong password and save it.
- **iOS (WKWebView):** password suggestions and saving to iCloud Keychain work only with the same
  `webcredentials:<domain>` Associated Domains entitlement that passkeys need.
- **Android (System WebView):** suggestions come from the device's autofill service (e.g. Google
  Password Manager) and are often unavailable inside WebViews; strong password generation may not
  appear at all. Users can still type their own password.

## Email links (verification and password reset)

- Verification and reset emails contain links to the web domain (`/verify-email`, `/reset-password`).
- To open them in the app instead of the browser, the shells need Universal Links (iOS, same
  `apple-app-site-association` file, `applinks` section) and Android App Links (`assetlinks.json` +
  intent filter with `autoVerify`). The shell must then load the incoming URL in its WebView.
- If the link opens in the system browser instead, the session is created in the browser, not in the app;
  the user then signs in inside the app normally. This is acceptable until deep links exist.

## Future OAuth providers (not planned yet)

- Google blocks OAuth inside embedded WebViews (`disallowed_useragent`). OAuth must run in
  `ASWebAuthenticationSession` (iOS) / Custom Tabs (Android) via a bridge call, then return to the app.
- App Store rules require Sign in with Apple if other third-party sign-in options are offered.
