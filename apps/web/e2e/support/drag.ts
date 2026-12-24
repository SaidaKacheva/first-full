import type { Locator, Page } from '@playwright/test';

async function centerOf(locator: Locator): Promise<{ x: number; y: number }> {
  const box = await locator.boundingBox();
  if (!box) throw new Error('Element is not visible');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Drags `handle` with the mouse until it is over `target`. */
async function mouseDrag(page: Page, handle: Locator, target: Locator): Promise<void> {
  const from = await centerOf(handle);
  const to = await centerOf(target);

  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  // A first small move gets past the sensor's activation distance.
  await page.mouse.move(from.x, from.y + 10, { steps: 2 });
  await page.mouse.move(to.x, to.y, { steps: 10 });
  await page.mouse.up();
}

/**
 * Drags `handle` with a finger until it is over `target`: touch, hold past the sensor's delay, move,
 * lift. Playwright has no touch drag, so the touch events are dispatched in the page, all on the
 * element the touch started on, as a real browser does.
 */
async function touchDrag(handle: Locator, target: Locator): Promise<void> {
  const to = await centerOf(target);

  await handle.evaluate(async (element, targetY) => {
    const rect = element.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const startY = rect.top + rect.height / 2;
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    function fire(type: 'touchstart' | 'touchmove' | 'touchend', y: number) {
      // Playwright's WebKit has no Touch constructor, so the touch points are plain objects with
      // the fields the drag sensor reads; the event itself is still a real TouchEvent.
      const touch = { identifier: 1, target: element, clientX: x, clientY: y, pageX: x, pageY: y };
      const active = type === 'touchend' ? [] : [touch];
      const event = new TouchEvent(type, { bubbles: true, cancelable: true });
      Object.defineProperties(event, {
        touches: { value: active },
        targetTouches: { value: active },
        changedTouches: { value: [touch] },
      });
      element.dispatchEvent(event);
    }

    fire('touchstart', startY);
    await wait(300);
    const steps = 10;
    for (let step = 1; step <= steps; step += 1) {
      fire('touchmove', startY + ((targetY - startY) * step) / steps);
      await wait(30);
    }
    await wait(100);
    fire('touchend', targetY);
  }, to.y);
}

/** Drags `handle` over `target` the way the device does: a finger on phones, the mouse elsewhere. */
export async function dragHandle(page: Page, handle: Locator, target: Locator): Promise<void> {
  // Touch events exist only where the browser emulates a touch screen (the phone projects).
  const hasTouch = await page.evaluate(() => 'ontouchstart' in window);
  if (hasTouch) {
    await touchDrag(handle, target);
  } else {
    await mouseDrag(page, handle, target);
  }
}

/**
 * Waits until a keyboard drag that was just picked up listens for the arrow keys. dnd-kit's keyboard
 * sensor starts the drag (and so the "Picked up" announcement) in the keydown that picks the item up,
 * but adds its own keydown listener only in a `setTimeout` after it, so that keydown does not also
 * drop the item. A timer set later with the same delay always runs after that one, so once it fires
 * the sensor is listening.
 */
export async function waitForKeyboardSensor(page: Page): Promise<void> {
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve)));
}
