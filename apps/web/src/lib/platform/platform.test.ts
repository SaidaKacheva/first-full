import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  NATIVE_APP_USER_AGENT_MARKER,
  NATIVE_MESSAGE_TYPE,
  isNativeApp,
  openExternalUrl,
} from './platform';

const URL = 'https://example.com';

function mockUserAgent(userAgent: string) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
}

describe('platform', () => {
  afterEach(() => {
    delete window.nativeBridge;
    delete window.webkit;
  });

  it('detects the native shell by the User-Agent marker', () => {
    mockUserAgent(`Mozilla/5.0 Mobile ${NATIVE_APP_USER_AGENT_MARKER}/1.0`);
    expect(isNativeApp()).toBe(true);

    mockUserAgent('Mozilla/5.0 Mobile Safari');
    expect(isNativeApp()).toBe(false);
  });

  it('opens external URLs via the Android bridge inside the native shell', () => {
    mockUserAgent(NATIVE_APP_USER_AGENT_MARKER);
    const postMessage = vi.fn();
    window.nativeBridge = { postMessage };
    const openSpy = vi.spyOn(window, 'open');

    openExternalUrl(URL);

    expect(JSON.parse(postMessage.mock.lastCall?.[0] as string)).toEqual({
      type: NATIVE_MESSAGE_TYPE.OpenExternalUrl,
      payload: { url: URL },
    });
    expect(openSpy).not.toHaveBeenCalled();
  });

  it('prefers the iOS WKWebView message handler', () => {
    mockUserAgent(NATIVE_APP_USER_AGENT_MARKER);
    const postMessage = vi.fn();
    window.webkit = { messageHandlers: { nativeBridge: { postMessage } } };

    openExternalUrl(URL);

    expect(postMessage).toHaveBeenCalledOnce();
  });

  it('falls back to a new browser tab on the web', () => {
    mockUserAgent('Mozilla/5.0 Chrome');
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null);

    openExternalUrl(URL);

    expect(openSpy).toHaveBeenCalledWith(URL, '_blank', 'noopener,noreferrer');
  });
});
