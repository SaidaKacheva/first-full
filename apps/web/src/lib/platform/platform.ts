/**
 * Platform layer: the only place that knows whether the app runs inside the native iOS/Android
 * WebView shell. UI code calls these functions instead of WebView-unsafe browser APIs.
 */

/** The native shells append this token to the WebView User-Agent. */
export const NATIVE_APP_USER_AGENT_MARKER = 'FullNativeApp';

/** Name of the message handler registered by the native shells. */
export const NATIVE_BRIDGE_NAME = 'nativeBridge';

export const NATIVE_MESSAGE_TYPE = {
  OpenExternalUrl: 'openExternalUrl',
} as const;

export type NativeMessageType = (typeof NATIVE_MESSAGE_TYPE)[keyof typeof NATIVE_MESSAGE_TYPE];

export interface NativeMessage {
  type: NativeMessageType;
  payload: Record<string, unknown>;
}

interface MessageHandler {
  postMessage(message: string): void;
}

declare global {
  interface Window {
    // Android: injected via WebView.addJavascriptInterface().
    [NATIVE_BRIDGE_NAME]?: MessageHandler;
    // iOS: registered via WKUserContentController.add(_:name:).
    webkit?: { messageHandlers?: Record<string, MessageHandler | undefined> };
  }
}

export function isNativeApp(): boolean {
  return (
    typeof navigator !== 'undefined' && navigator.userAgent.includes(NATIVE_APP_USER_AGENT_MARKER)
  );
}

function getMessageHandler(): MessageHandler | undefined {
  if (typeof window === 'undefined') return undefined;

  return window.webkit?.messageHandlers?.[NATIVE_BRIDGE_NAME] ?? window[NATIVE_BRIDGE_NAME];
}

/** Sends a message to the native shell. Returns false when no bridge is available. */
export function postNativeMessage(message: NativeMessage): boolean {
  const handler = getMessageHandler();
  if (!handler) return false;

  handler.postMessage(JSON.stringify(message));
  return true;
}

/**
 * Opens a URL outside the app: in the system browser when running in the native shell
 * (WebViews ignore `window.open` / `target="_blank"`), in a new tab otherwise.
 */
export function openExternalUrl(url: string): void {
  if (
    isNativeApp() &&
    postNativeMessage({ type: NATIVE_MESSAGE_TYPE.OpenExternalUrl, payload: { url } })
  ) {
    return;
  }

  // eslint-disable-next-line no-restricted-properties -- the platform layer is the one allowed caller.
  window.open(url, '_blank', 'noopener,noreferrer');
}
