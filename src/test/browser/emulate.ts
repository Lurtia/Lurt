// Device and user settings for `test.use(...)`. Theme, direction and reduced
// motion per story are also options of openStory.
import { expect, type Locator, type Page } from '@playwright/test';

export const emulate = {
  reducedMotion: { contextOptions: { reducedMotion: 'reduce' as const } },
  forcedColors: { contextOptions: { forcedColors: 'active' as const } },
  /** A phone-sized touch screen. Use `locator.tap()`. */
  touch: { hasTouch: true, viewport: { width: 390, height: 844 } },
  /** 1280×720 at 200% browser zoom: half the CSS pixels, twice as dense. */
  zoom200: { viewport: { width: 640, height: 360 }, deviceScaleFactor: 2 },
  /** WCAG reflow: 1280px at 400% zoom. */
  reflow: { viewport: { width: 320, height: 640 } },
};

/** A system colour as the browser paints it here, under forced colours too. */
export const systemColor = (page: Page, name: string) =>
  page.evaluate((color) => {
    const probe = document.createElement('i');
    probe.style.cssText = `forced-color-adjust: none; color: ${color}`;
    document.body.append(probe);
    const painted = getComputedStyle(probe).color;
    probe.remove();
    return painted;
  }, name);

/**
 * In forced colours: a control with an edge of its own shows one edge at rest,
 * and focus turns the ring round it to the highlight colour.
 */
export async function expectOneEdge(control: Locator, focus: () => Promise<unknown>) {
  const page = control.page();
  await expect(control).toHaveCSS('outline-color', await systemColor(page, 'Canvas'));
  await focus();
  await expect(control).toHaveCSS('outline-color', await systemColor(page, 'Highlight'));
}

/**
 * In forced colours: a row of a list draws no outline at rest, where it would
 * run into its neighbours, and one once it has focus.
 */
export async function expectOutlineOnFocusAlone(control: Locator, focus: () => Promise<unknown>) {
  await expect(control).toHaveCSS('outline-style', 'none');
  await focus();
  await expect(control).toHaveCSS('outline-style', 'solid');
}

/** Nothing makes the page scroll sideways. */
export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, 'the page scrolls sideways by this many pixels').toBeLessThanOrEqual(0);
}

/**
 * WCAG 2.2 target size (AA): at least 24×24. A smaller control that relies on
 * spacing or a larger clickable parent needs its own check.
 */
export async function expectTargetSize(locator: Locator, minimum = 24) {
  const all = await locator.all();
  expect(all.length, `no element matches ${locator}`).toBeGreaterThan(0);
  for (const element of all) {
    const box = await element.boundingBox();
    if (!box) continue;
    expect
      .soft(Math.min(box.width, box.height), `${element} is ${box.width}×${box.height}`)
      .toBeGreaterThanOrEqual(minimum - 0.5);
  }
}

/** A finger drag, through CDP: Chromium only, with `emulate.touch`. */
export async function swipe(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
  steps = 12,
) {
  const session = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', point?: { x: number; y: number }) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] });
  await send('touchStart', from);
  for (let step = 1; step <= steps; step++) {
    await send('touchMove', {
      x: from.x + ((to.x - from.x) * step) / steps,
      y: from.y + ((to.y - from.y) * step) / steps,
    });
    await page.evaluate(() => new Promise((frame) => requestAnimationFrame(frame)));
  }
  await send('touchEnd');
  await session.detach();
}
