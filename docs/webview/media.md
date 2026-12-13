# Images and video in the WebView shells

Status: lesson articles can contain images (linked from any `https://` address) and YouTube or Vimeo
videos. Nothing below is implemented in the shells yet.

## What the web does

- **Images** (`ArticleImage`, `apps/web/src/components/ArticleView/components/ArticleImage/`) are plain
  `<img>` elements pointing at the author's address, with `loading="lazy"` and
  `referrerPolicy="no-referrer"`. If an image fails to load, a placeholder with its alt text replaces it.
  The CSP allows `img-src https:` (`apps/web/src/lib/security/contentSecurityPolicy.ts`).
- **Videos** (`VideoEmbed`, `.../ArticleView/components/VideoEmbed/`) start as a card with a Play
  button. Only after a tap does the page add an `<iframe>` with the player:
  `https://www.youtube-nocookie.com/embed/<id>?autoplay=1&playsinline=1&rel=0` or
  `https://player.vimeo.com/video/<id>?autoplay=1&dnt=1`. The iframe has
  `allow="autoplay; encrypted-media; picture-in-picture; fullscreen"` and
  `referrerPolicy="strict-origin-when-cross-origin"`. The CSP allows only these two hosts in
  `frame-src`.

## What the shells must do

- **iOS (WKWebView):**
  - set `allowsInlineMediaPlayback = true` in the `WKWebViewConfiguration`. Without it, iPhone plays
    every video full screen at once, and `playsinline=1` in the player URL has no effect;
  - `mediaTypesRequiringUserActionForPlayback` can stay at its default: playback always starts from a
    tap on Play, and `autoplay=1` only spares a second tap inside the player.
- **Android (System WebView):**
  - implement `WebChromeClient.onShowCustomView` / `onHideCustomView`: the player's full-screen
    button does nothing without them. The shell shows the given view over its UI and restores it on
    hide;
  - `setMediaPlaybackRequiresUserGesture` can stay `true` (the default), for the same reason as on iOS.
- **Both:**
  - YouTube refuses to play an embed that sends no referrer. The app is loaded by its `https://` URL,
    so the iframe gets one. A shell that loads the page from a local file or a custom scheme would
    break video;
  - images and players come from other hosts. The shell must not limit page loads to the app's own
    origin; open only top-level navigation to other sites externally (see `openExternalUrl()`), not
    subresources and iframes.
