# Content-Security-Policy and security headers in the WebView shells

Status: the web app sends a strict CSP and security headers (implemented). Nothing below is
implemented in the shells yet.

## What the web app sends

- **CSP** (`apps/web/src/proxy.ts`, policy in `apps/web/src/lib/security/contentSecurityPolicy.ts`):
  a new nonce per page request; `script-src 'self' 'nonce-…' 'strict-dynamic'`, `connect-src 'self'`,
  `frame-ancestors 'none'`, `object-src 'none'`, `form-action 'self'`.
- **Other headers** (`apps/web/next.config.ts`): `X-Frame-Options: DENY`, `X-Content-Type-Options`,
  `Referrer-Policy`, `Permissions-Policy` (camera, microphone and geolocation off; WebAuthn allowed for
  the page's own origin), HSTS in production.

## What the shells must do

- **Inject bridge code natively, never as a `<script>` tag.** The CSP blocks any script without this
  request's nonce. Code run with `WKWebView.evaluateJavaScript` / `WKUserScript` (iOS) or
  `WebView.evaluateJavascript` / `addJavascriptInterface` / `WebViewCompat.addDocumentStartJavaScript`
  (Android) is not subject to the page's CSP. A bridge that appends `<script>` elements or loads a script
  from another origin would be blocked.
- **Load the app as the top-level page.** `frame-ancestors 'none'` and `X-Frame-Options: DENY` do not
  affect a WebView's main frame, but the app cannot be embedded in an `<iframe>` (for example inside a
  native-hosted HTML wrapper).
- **Do not load the app over plain HTTP.** HSTS forces HTTPS; keep App
  Transport Security on (iOS) and `usesCleartextTraffic="false"` (Android).
- **Native features stay native.** `Permissions-Policy` turns off camera, microphone and geolocation for
  the page. When a feature needs one of them, it goes through the bridge (`src/lib/platform`) and the
  shell asks for the OS permission; if the web page itself must use the browser API, the header in
  `next.config.ts` has to allow it first.
- **Open external links outside the WebView** (already required by `openExternalUrl()`):
  `connect-src` and `form-action` allow only the app's own origin, and `frame-src` only the YouTube and
  Vimeo players, so third-party pages cannot be loaded inside the app's document anyway. `img-src`
  allows any `https:` image for lesson articles (see [media.md](./media.md)).

## Web code that depends on this

- `apps/web/src/proxy.ts` must keep running for every page; a page served without the nonce header
  loses all scripts.
- HTML must not be cached by a CDN or the shell's own cache layer: a cached page carries an old nonce
  (see `docs/deployment.md`).
