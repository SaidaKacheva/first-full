import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PageScrollbar, SCROLL_IDLE_DELAY_MS, getThumbGeometry } from './PageScrollbar';

describe('getThumbGeometry', () => {
  it('returns nothing when the page fits the window', () => {
    expect(getThumbGeometry(800, 800, 0)).toBeNull();
  });

  it('sizes the thumb by the visible share and moves it with the scroll position', () => {
    // Track: 800 - 2 * 2 = 796px; half the page is visible.
    expect(getThumbGeometry(800, 1600, 0)).toEqual({ height: 398, top: 0 });
    expect(getThumbGeometry(800, 1600, 800)).toEqual({ height: 398, top: 398 });
  });

  it('keeps a minimum size and stays inside the track while rubber-banding', () => {
    expect(getThumbGeometry(800, 100_000, -50)).toEqual({ height: 32, top: 0 });
    expect(getThumbGeometry(800, 100_000, 200_000)).toEqual({ height: 32, top: 764 });
  });
});

describe('PageScrollbar', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800);
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(1600);
    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(400);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function renderThumb() {
    render(<PageScrollbar />);
    return { thumb: screen.getByTestId('page-scrollbar') };
  }

  it('shows the thumb at the scroll position while scrolling, then hides it', () => {
    const { thumb } = renderThumb();
    expect(thumb.className).not.toMatch(/visible/);

    fireEvent.scroll(window);
    expect(thumb.className).toMatch(/visible/);
    expect(thumb).toHaveStyle({ height: '398px', transform: 'translateY(199px)' });

    // Each scroll restarts the countdown.
    act(() => {
      vi.advanceTimersByTime(SCROLL_IDLE_DELAY_MS - 1);
    });
    fireEvent.scroll(window);
    act(() => {
      vi.advanceTimersByTime(SCROLL_IDLE_DELAY_MS - 1);
    });
    expect(thumb.className).toMatch(/visible/);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(thumb.className).not.toMatch(/visible/);
  });

  it('stays hidden when the page does not scroll', () => {
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(800);
    const { thumb } = renderThumb();

    fireEvent.scroll(window);

    expect(thumb.className).not.toMatch(/visible/);
  });

  it('is hidden from assistive technology', () => {
    const { thumb } = renderThumb();

    expect(thumb).toHaveAttribute('aria-hidden', 'true');
  });
});
