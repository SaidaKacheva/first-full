# Navigation and unsaved changes in the WebView shells

Status: the course form warns about unsaved changes on the web. Nothing below is implemented in the
shells yet.

## What the web does

Forms that save with a Save button (course title and description, later lessons) track unsaved changes
with `useUnsavedChangesGuard` (`apps/web/src/lib/forms/useUnsavedChangesGuard.ts`). While a form has
unsaved changes:

- **In-app links** (`<a>` / Next.js `<Link>` to the same origin) open an in-app "Discard changes?"
  dialog before navigating.
- **Closing or reloading the tab** fires `beforeunload`, and the browser shows its own prompt.

The Next.js App Router has no API to block other navigations, so these pass **without asking**:

- the browser Back/Forward buttons and swipe gestures;
- `router.push`/`router.back` calls made by the app itself.

## What the shells must know

- **Android back button:** a shell that maps it to `WebView.goBack()` leaves a dirty form silently and
  loses the changes. This is accepted for now. If it becomes a problem, the shell can ask the page first
  through the bridge (`src/lib/platform`) before going back; that needs a new bridge message and a hook
  that answers it from `useUnsavedChangesGuard`.
- **iOS back swipe:** with `allowsBackForwardNavigationGestures` enabled, the swipe behaves like the
  Android back button above.
- **`beforeunload` does not fire in WebViews** when the user leaves the app or the OS kills it, and
  WebViews show no prompt for it. A shell must not rely on it, and must not try to show a native prompt
  of its own: closing the app is never blocked.
- In-app links work in the shells as on the web: the dialog is plain HTML, no native code is involved.
