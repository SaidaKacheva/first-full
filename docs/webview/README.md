# WebView shell notes

The web app will be wrapped into native iOS (WKWebView) and Android (System WebView) apps. The shells are
not built yet. This folder collects everything the shells will need to handle, written down while the web
features are built, so nothing is rediscovered later.

Each file covers one topic and says what the shell must do, why, and which web code depends on it.
Platform details are noted as known when written; check them against current Apple/Android docs before
implementing a shell.

## Topics

| File                                   | Topic                                                                    |
| -------------------------------------- | ------------------------------------------------------------------------ |
| [auth.md](./auth.md)                   | Session cookies, passkeys (WebAuthn), email links for verification/reset |
| [csp.md](./csp.md)                     | Content-Security-Policy, security headers, injecting bridge code         |
| [drag-and-drop.md](./drag-and-drop.md) | Reordering lists by touch: long press, scrolling, pull-to-refresh        |
| [media.md](./media.md)                 | Article images and YouTube/Vimeo players: inline playback, full screen   |
| [navigation.md](./navigation.md)       | Back button and gestures vs. the unsaved-changes guard                   |
| [theming.md](./theming.md)             | Light/dark mode: OS preference, theme cookie, native bar colors          |
