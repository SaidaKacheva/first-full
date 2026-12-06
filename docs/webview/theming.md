# Light and dark themes

Web code: `apps/web/src/styles/themes/*` (palette and modes), `apps/web/src/app/globals.scss` (selectors),
`apps/web/src/lib/theme/*` (cookie), `apps/web/src/components/ThemeToggle`, `apps/web/src/app/layout.tsx`.

## How the web app picks a mode

- No `theme-mode` cookie: CSS follows `prefers-color-scheme`.
- The header toggle writes `theme-mode=light|dark` (`Path=/`, one year, `SameSite=Lax`) from JavaScript
  and sets `data-theme-mode` on `<html>`. The server reads the cookie and renders the same attribute, so a
  reload shows the picked mode without a flash.
- `<meta name="theme-color">` has one value per `prefers-color-scheme` (`#ffffff` light, `#1c2627` dark, the header color).
  It follows the OS, not the toggle.

## What the shells must do

- **iOS (WKWebView):** `prefers-color-scheme` follows the system appearance by default. Do not force
  `overrideUserInterfaceStyle` on the web view, or the OS-driven mode stops working.
- **Android (System WebView):** with `targetSdk` 33+, `prefers-color-scheme: dark` is reported only when
  the app theme is dark (a `DayNight` theme with `isLightTheme=false` in night mode). Keep algorithmic
  darkening off (`WebSettingsCompat.setAlgorithmicDarkeningAllowed(settings, false)`): the app ships its
  own dark theme, and auto-darkening would recolor it again.
- **Cookies:** the `theme-mode` cookie must survive app restarts (the default persistent cookie store on
  both platforms does this; do not use a non-persistent `WKWebsiteDataStore`).
- **Status/navigation bars:** the native bars are not colored by `theme-color` inside a WebView. Color them
  from the header background (light `#ffffff`, dark `#1c2627`). If the user picked a mode with the toggle,
  the shell needs the active mode from the page; that needs a bridge message (not built yet).
