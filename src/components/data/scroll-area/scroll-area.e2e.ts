import type { Locator, Page } from '@playwright/test';

import {
  emulate,
  expect,
  expectFocusVisible,
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  expectSmooth,
  openStory,
  recordMotion,
  settle,
  swipe,
  tabTo,
  test,
} from '../../../test/browser';

const bar = (axis = 'vertical') => `[data-slot=scroll-area-scrollbar][data-orientation=${axis}]`;
const thumb = (axis = 'vertical') => `${bar(axis)} > [data-slot=scroll-area-thumb]`;
const viewport = '[data-slot=scroll-area-viewport]';

/**
 * Base UI places the thumb on the scroll event, which WebKit can send a frame
 * after the scroll position has changed. Two frames are too few for an ease to
 * catch up, so the thumb still has to be placed at once.
 */
function thumbPlaced(page: Page) {
  return page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
}

/** A box, measured from the root of its scroll area. */
function place(locator: Locator) {
  return locator.evaluate((element) => {
    const root = element.closest('[data-slot=scroll-area]')!.getBoundingClientRect();
    const box = element.getBoundingClientRect();
    return {
      x: Math.round(box.x - root.x),
      y: Math.round(box.y - root.y),
      width: Math.round(box.width),
      height: Math.round(box.height),
    };
  });
}

const style = (locator: Locator, property: string) =>
  locator.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);

const scroll = (locator: Locator) =>
  locator.evaluate((element) => ({ top: element.scrollTop, left: element.scrollLeft }));

async function centre(locator: Locator) {
  const box = (await locator.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** The running animations of an element, by the property they change. */
const animating = (locator: Locator) =>
  locator.evaluate((element) =>
    element
      .getAnimations()
      .filter((animation) => animation.playState === 'running')
      .flatMap((animation) =>
        'transitionProperty' in animation
          ? [(animation as CSSTransition).transitionProperty]
          : (animation.effect as KeyframeEffect)
              .getKeyframes()
              .flatMap((frame) =>
                Object.keys(frame).filter(
                  (key) => !['offset', 'easing', 'composite', 'computedOffset'].includes(key),
                ),
              ),
      )
      .filter((name, index, all) => all.indexOf(name) === index)
      .sort(),
  );

async function openPlayground(page: Page, orientation: string, surface = true) {
  await openStory(page, 'data-scrollarea--playground', { args: { orientation, surface } });
  await settle(page);
}

// Such as `sr-only` text at the end of a long list: the box that scrolls holds
// it, so that it does not stick out below and stretch the page.
test('keeps what is placed absolutely in it inside', async ({ page }) => {
  await openPlayground(page, 'vertical');
  const heights = await page.locator(viewport).evaluate((element) => {
    const filler = document.createElement('div');
    filler.style.height = '5000px';
    const hidden = document.createElement('span');
    hidden.style.position = 'absolute';
    hidden.textContent = 'Out of sight';
    element.firstElementChild!.append(filler, hidden);
    const root = document.documentElement;
    return { page: root.scrollHeight, view: root.clientHeight };
  });
  expect(heights.page).toBeLessThanOrEqual(heights.view);
});

test.describe('the Figma frames', () => {
  test('vertical', async ({ page }) => {
    await openPlayground(page, 'vertical');
    expect(await place(page.locator(bar()))).toMatchObject({ x: 264, y: 16, height: 208 });
    expect(await place(page.locator(bar()))).toMatchObject({ width: 12 });
    expect(await place(page.locator(thumb()))).toMatchObject({ x: 267, y: 18, width: 6 });
    expect(await place(page.locator('#storybook-root li').first())).toMatchObject({
      x: 8,
      y: 8,
      width: 256,
    });
  });

  test('horizontal', async ({ page }) => {
    await openPlayground(page, 'horizontal');
    expect(await place(page.locator(bar('horizontal')))).toEqual({
      x: 16,
      y: 130,
      width: 328,
      height: 12,
    });
    expect(await place(page.locator(thumb('horizontal')))).toMatchObject({
      x: 18,
      y: 133,
      height: 6,
    });
    expect(await place(page.locator('#storybook-root li').first())).toEqual({
      x: 8,
      y: 8,
      width: 136,
      height: 120,
    });
  });

  test('both', async ({ page }) => {
    await openPlayground(page, 'both');
    expect(await place(page.locator(bar()))).toEqual({ x: 344, y: 18, width: 12, height: 156 });
    expect(await place(page.locator(bar('horizontal')))).toEqual({
      x: 16,
      y: 186,
      width: 320,
      height: 12,
    });
  });

  test('without the surface the scrollbar is at the edge, with room beside it', async ({
    page,
  }) => {
    await openPlayground(page, 'vertical', false);
    expect(await place(page.locator(bar()))).toEqual({ x: 268, y: 0, width: 12, height: 240 });
    expect(await place(page.locator('#storybook-root li').first())).toMatchObject({
      x: 0,
      width: 260,
    });
    expect(await style(page.locator('[data-slot=scroll-area]'), 'box-shadow')).toBe('none');
  });
});

test('the thumb grows and a track appears under the pointer, both smoothly', async ({ page }) => {
  await openPlayground(page, 'vertical');
  const track = page.locator(bar());
  const handle = page.locator(thumb());
  const idle = await style(handle, 'background-color');
  expect(await style(track, 'background-color')).toBe('rgba(0, 0, 0, 0)');
  // Over the content, which is not the scrollbar.
  await page.locator('#storybook-root li').first().hover();
  await settle(page);
  expect(await place(handle)).toMatchObject({ width: 6 });

  for (const [action, width] of [
    [() => track.hover({ position: { x: 6, y: 150 } }), 8],
    [() => page.mouse.move(0, 0), 6],
  ] as const) {
    await expectSmooth(await recordMotion(page, { targets: { thumb: thumb() }, action }));
    expect((await place(handle)).width).toBe(width);
  }
  // The colours cross over too, which the recording does not measure.
  await track.hover({ position: { x: 6, y: 150 } });
  expect(await animating(track)).toEqual(['background-color']);
  expect(await animating(handle)).toEqual(['background-color', 'width']);
  await settle(page);
  expect(await style(track, 'background-color')).not.toBe('rgba(0, 0, 0, 0)');
  expect(await style(handle, 'background-color')).not.toBe(idle);
  expect(await place(handle)).toMatchObject({ x: 266, width: 8 });

  // Away and back before either has played out.
  await expectSmooth(
    await recordMotion(page, {
      targets: { thumb: thumb() },
      action: async () => {
        await page.mouse.move(0, 0);
        await page.waitForTimeout(120);
        await track.hover({ position: { x: 6, y: 150 } });
        await page.waitForTimeout(120);
        await page.mouse.move(0, 0);
      },
    }),
    // Turning back is what was asked for.
    { ignore: ['backward'] },
  );
});

test('dragging the thumb scrolls, and keeps its look off the scrollbar', async ({ page }) => {
  await openPlayground(page, 'vertical');
  const track = page.locator(bar());
  const handle = page.locator(thumb());
  const area = page.locator(viewport);
  const from = await centre(handle);
  await page.mouse.move(from.x, from.y);
  await settle(page);
  const hover = await style(handle, 'background-color');

  await page.mouse.down();
  await expect(track).toHaveAttribute('data-dragging', '');
  await settle(page);
  const dragging = await style(handle, 'background-color');
  expect(dragging).not.toBe(hover);

  const before = await place(handle);
  await page.mouse.move(from.x - 200, from.y + 40, { steps: 5 });
  await expect.poll(async () => (await scroll(area)).top).toBeGreaterThan(20);
  await thumbPlaced(page);
  // The thumb is under the pointer at once: nothing eases during a drag.
  expect((await place(handle)).y - before.y).toBeGreaterThanOrEqual(38);
  expect(await animating(handle)).not.toContain('height');
  expect(await animating(handle)).not.toContain('translate');
  await settle(page);
  expect(await style(handle, 'background-color')).toBe(dragging);
  expect((await place(handle)).width).toBe(8);

  await page.mouse.up();
  await expect(track).not.toHaveAttribute('data-dragging');
  // WebKit may leave :hover on what held the pointer until it moves again.
  await page.mouse.move(0, 0);
  await settle(page);
  expect((await place(handle)).width).toBe(6);
});

test('a press on the track jumps there and drags on', async ({ page }) => {
  await openPlayground(page, 'vertical');
  const track = page.locator(bar());
  await track.hover({ position: { x: 6, y: 190 } });
  await page.mouse.down();
  await expect(track).toHaveAttribute('data-dragging', '');
  await expect.poll(async () => (await scroll(page.locator(viewport))).top).toBeGreaterThan(50);
  await page.mouse.up();
  await expect(track).not.toHaveAttribute('data-dragging');
});

test('the wheel over a scrollbar scrolls, and the thumb does not lag', async ({ page }) => {
  await openPlayground(page, 'vertical');
  await page.locator(bar()).hover({ position: { x: 6, y: 100 } });
  await page.mouse.wheel(0, 60);
  await expect.poll(async () => (await scroll(page.locator(viewport))).top).toBeGreaterThan(30);
  expect(await animating(page.locator(thumb()))).not.toContain('translate');
});

test('is a Tab stop with a visible ring, and scrolls with the keys', async ({ page }) => {
  await openPlayground(page, 'vertical');
  const area = page.locator(viewport);
  await expect(page.getByRole('region', { name: 'Files' })).toHaveAttribute('tabindex', '0');
  await tabTo(page, area);
  await expectFocusVisible(area);
  // Headless WebKit paints a keyboard scroll one key press late, on a plain
  // scroller too, so press until it shows.
  const press = async (key: string, done: (left: { top: number; end: number }) => boolean) => {
    await expect(async () => {
      await page.keyboard.press(key);
      await page.waitForTimeout(100);
      const left = await area.evaluate((el) => ({
        top: el.scrollTop,
        end: el.scrollHeight - el.clientHeight - el.scrollTop,
      }));
      expect(done(left)).toBe(true);
    }).toPass();
  };
  await press('ArrowDown', ({ top }) => top > 0);
  await press('End', ({ end }) => end <= 1);
  await press('Home', ({ top }) => top <= 1);
});

test('with nothing to scroll there is no scrollbar and no Tab stop', async ({ page }) => {
  await openStory(page, 'data-scrollarea--no-overflow');
  await settle(page);
  for (const area of await page.locator(viewport).all()) {
    await expect(area).toHaveAttribute('tabindex', '-1');
  }
  for (const track of await page.locator('[data-slot=scroll-area-scrollbar]').all()) {
    await expect(track).toBeHidden();
  }
});

test.describe('content that changes', () => {
  const press = (page: Page, name: string) => () => page.getByRole('button', { name }).click();
  const targets = { thumb: thumb(), bar: bar() };

  test('the thumb eases to its new length and place', async ({ page }) => {
    await openStory(page, 'data-scrollarea--changing-content');
    await settle(page);
    for (const name of ['Many', 'Some', 'Many']) {
      await expectSmooth(await recordMotion(page, { targets, action: press(page, name) }));
    }
    // Scrolled halfway, where more rows move the thumb as well.
    await page.locator(viewport).evaluate((el) => (el.scrollTop = 400));
    await settle(page);
    await expectSmooth(await recordMotion(page, { targets, action: press(page, 'Some') }));
  });

  test('the scrollbar fades out and in, keeping the thumb as it was', async ({ page }) => {
    await openStory(page, 'data-scrollarea--changing-content');
    await settle(page);
    // From the end, where the rows that leave take the scroll position along.
    await page.locator(viewport).evaluate((el) => (el.scrollTop = el.scrollHeight));
    await settle(page);
    const before = (await page.locator(thumb()).boundingBox())!;
    const out = await recordMotion(page, { targets, action: press(page, 'Few') });
    await expectSmooth(out);
    for (const frame of out.frames) {
      if (!frame.targets.thumb) continue;
      expect(Math.abs(frame.targets.thumb.height - before.height)).toBeLessThan(1);
      expect(Math.abs(frame.targets.thumb.y - before.y)).toBeLessThan(1);
    }
    await expect(page.locator(bar())).toBeHidden();

    await expectSmooth(await recordMotion(page, { targets, action: press(page, 'Some') }));
    await expect(page.locator(bar())).toBeVisible();
  });

  test('changes its mind halfway', async ({ page }) => {
    await openStory(page, 'data-scrollarea--changing-content');
    await settle(page);
    await expectSmooth(
      await recordMotion(page, {
        targets,
        action: async () => {
          await press(page, 'Many')();
          await page.waitForTimeout(150);
          await press(page, 'Few')();
          await page.waitForTimeout(150);
          await press(page, 'Some')();
        },
      }),
      // There and back again is what was asked for.
      { allowReturn: true, ignore: ['backward', 'overshoot', 'jitter'] },
    );
  });

  test('the other scrollbar comes and goes', async ({ page }) => {
    await openStory(page, 'data-scrollarea--changing-content');
    await settle(page);
    const both = { thumb: thumb(), wide: bar('horizontal') };
    await expectSmooth(await recordMotion(page, { targets: both, action: press(page, 'Wide') }));
    await expect(page.locator(bar('horizontal'))).toBeVisible();
    await expectSmooth(await recordMotion(page, { targets: both, action: press(page, 'Wide') }));
    await expect(page.locator(bar('horizontal'))).toBeHidden();
  });
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('nothing grows or slides, the fade stays', async ({ page }) => {
    await openStory(page, 'data-scrollarea--changing-content');
    await settle(page);
    const targets = { thumb: thumb(), bar: bar() };
    const press = (name: string) => () => page.getByRole('button', { name }).click();
    for (const name of ['Many', 'Few', 'Some']) {
      await expectSmooth(await recordMotion(page, { targets, action: press(name) }), {
        reducedMotion: true,
        // The thumb takes its new length at once: that is no motion.
        ignore: ['moved', 'jump'],
      });
      expect(await animating(page.locator(thumb()))).toEqual([]);
    }

    await page.locator(bar()).hover({ position: { x: 6, y: 100 } });
    expect(await animating(page.locator(thumb()))).toEqual(['background-color']);
    expect((await place(page.locator(thumb()))).width).toBe(8);
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('the thumb, the track and focus stay visible', async ({ page }) => {
    await openPlayground(page, 'vertical');
    const handle = page.locator(thumb());
    const canvas = await style(page.locator('body'), 'background-color');
    expect(await style(handle, 'background-color')).not.toBe(canvas);
    await handle.hover();
    await settle(page);
    expect(await style(page.locator(bar()), 'outline-style')).toBe('solid');
    expect(await style(handle, 'background-color')).not.toBe(canvas);
    await page.mouse.down();
    expect(await style(handle, 'background-color')).not.toBe(canvas);
    await page.mouse.up();
    await page.mouse.move(0, 0);
    await tabTo(page, page.locator(viewport));
    await expectFocusVisible(page.locator(viewport));
    // The card keeps an edge without its shadow.
    expect(await style(page.locator('[data-slot=scroll-area]'), 'outline-style')).not.toBe('none');
  });
});

test('right to left, the scrollbar is on the left and the thumb starts on the right', async ({
  page,
}) => {
  await openStory(page, 'data-scrollarea--playground', {
    dir: 'rtl',
    args: { orientation: 'both' },
  });
  await settle(page);
  expect(await place(page.locator(bar()))).toMatchObject({ x: 4, y: 18 });
  const handle = page.locator(thumb('horizontal'));
  const track = await place(page.locator(bar('horizontal')));
  expect(track).toMatchObject({ x: 24, width: 320 });
  const start = await place(handle);
  expect(start.x + start.width).toBe(track.x + track.width - 2);

  const from = await centre(handle);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x - 30, from.y, { steps: 3 });
  await expect.poll(async () => (await scroll(page.locator(viewport))).left).toBeLessThan(-20);
  await thumbPlaced(page);
  expect(start.x - (await place(handle)).x).toBeGreaterThanOrEqual(28);
  await page.mouse.up();
});

test.describe('200% zoom', () => {
  test.use(emulate.zoom200);
  test('fits', async ({ page }) => {
    await openStory(page, 'data-scrollarea--examples');
    await expectNoHorizontalScroll(page);
  });
});

test.describe('320px', () => {
  test.use(emulate.reflow);
  for (const story of ['examples', 'orientations', 'long-content']) {
    test(`${story} fits`, async ({ page }) => {
      await openStory(page, `data-scrollarea--${story}`);
      await expectNoHorizontalScroll(page);
    });
  }
});

test.describe('touch', () => {
  test.use(emulate.touch);
  test.skip(({ browserName }) => browserName !== 'chromium', 'swipes need CDP');

  test('a finger scrolls the content and drags the thumb', async ({ page }) => {
    await openPlayground(page, 'vertical');
    const area = page.locator(viewport);
    const middle = await centre(area);
    await swipe(page, { x: middle.x, y: middle.y + 60 }, { x: middle.x, y: middle.y - 40 });
    await expect.poll(async () => (await scroll(area)).top).toBeGreaterThan(40);
    await area.evaluate((el) => el.scrollTo({ top: 0, behavior: 'instant' }));
    await settle(page);

    const from = await centre(page.locator(thumb()));
    await swipe(page, from, { x: from.x, y: from.y + 50 });
    await expect.poll(async () => (await scroll(area)).top).toBeGreaterThan(40);
    await expect(page.locator(bar())).not.toHaveAttribute('data-dragging');
  });
});

test('dark, hovered and focused, is accessible', async ({ page }) => {
  await openStory(page, 'data-scrollarea--examples', { theme: 'dark' });
  await page.locator(bar()).first().hover();
  await page.locator(viewport).first().focus();
  await settle(page);
  await expectNoAxeViolations(page);
});
