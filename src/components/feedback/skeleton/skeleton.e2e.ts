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
  tabTo,
  test,
  type Recording,
} from '../../../test/browser';

const targets = {
  box: '[data-slot=skeleton-content]',
  skeleton: '[data-slot=skeleton-placeholder]',
  content: '[data-slot=skeleton-content] p',
  after: '[data-testid=region] + p',
};

const open = async (page: Page, id: string, options?: Parameters<typeof openStory>[2]) => {
  await openStory(page, `feedback-skeleton--${id}`, options);
  await settle(page);
};
const finish = (page: Page) => page.getByRole('button', { name: 'Finish loading' }).click();
const reload = (page: Page) => page.getByRole('button', { name: 'Load again' }).click();

/** Lets the running transitions get a part of the way. */
const wait = (page: Page, ms: number) => page.waitForTimeout(ms);

const values = (
  recording: Recording,
  target: string,
  property: 'height' | 'width' | 'opacity' | 'y',
) =>
  recording.frames.flatMap((frame) => {
    const sample = frame.targets[target];
    return sample ? [Math.round(sample[property] * 100) / 100] : [];
  });

for (const story of ['resizing', 'shrinking']) {
  test(`swaps smoothly in both directions (${story})`, async ({ page }) => {
    await open(page, story);
    for (const action of [() => finish(page), () => reload(page)]) {
      const recording = await recordMotion(page, { targets, action });
      await expectSmooth(recording);
      // The height eases: it passes through many values, not two.
      expect(new Set(values(recording, 'box', 'height')).size).toBeGreaterThan(5);
      await settle(page);
    }
  });
}

for (const story of ['widening', 'narrowing']) {
  test(`eases the width where the content sets it (${story})`, async ({ page }) => {
    await open(page, story);
    for (const action of [() => finish(page), () => reload(page)]) {
      const recording = await recordMotion(page, {
        targets: { ...targets, card: '[data-testid=region]' },
        action,
      });
      await expectSmooth(recording);
      expect(new Set(values(recording, 'card', 'width')).size).toBeGreaterThan(5);
      // What fades out keeps the width it had, so none of it reflows.
      for (const target of ['skeleton', 'content']) {
        expect(new Set(values(recording, target, 'width')).size, target).toBeLessThan(2);
      }
      await settle(page);
    }
  });
}

test('eases on to content that grows during the swap', async ({ page }) => {
  await open(page, 'widening');
  const card = '[data-testid=region]';
  const recording = await recordMotion(page, {
    targets: { card },
    action: async () => {
      await finish(page);
      await wait(page, 250);
      // As a picture without a size of its own would.
      await page.locator(targets.content).evaluate((text) => {
        const picture = document.createElement('div');
        picture.style.height = '80px';
        text.after(picture);
      });
    },
  });
  await expectSmooth(recording);
  await settle(page);
  const [box, content] = await page
    .locator(targets.box)
    .evaluate((box) => [box.clientHeight, box.querySelector('p')!.parentElement!.clientHeight]);
  expect(box).toBe(content);
});

test('turns back halfway without a jump', async ({ page }) => {
  await open(page, 'resizing');
  for (const [first, second] of [
    [finish, reload],
    [reload, finish],
  ] as const) {
    const recording = await recordMotion(page, {
      targets,
      action: async () => {
        await first(page);
        await wait(page, 250);
        await second(page);
      },
    });
    // The box goes part of the way and returns.
    await expectSmooth(recording, { allowReturn: true });
    await settle(page);
    // Back where the other one starts.
    await first(page);
    await settle(page);
  }
});

// The recorder all but stops the animations it drives. This turns back while they
// run at their own pace.
test('carries on from where it is when turned back on the real clock', async ({ page }) => {
  await open(page, 'resizing');
  for (const delay of [0, 40, 90, 170]) {
    const [before, after] = await page.evaluate(async (delay) => {
      const button = document.querySelector('button')!;
      const box = document.querySelector('[data-slot=skeleton-content]')!;
      const opacity = (inside: Element | null) => {
        const layer = inside?.closest('.motion-fade');
        return layer ? Number(getComputedStyle(layer).opacity) : 0;
      };
      const read = () => ({
        height: box.getBoundingClientRect().height,
        skeleton: opacity(box.querySelector('[data-slot=skeleton-placeholder]')),
        content: opacity(box.querySelector('p')),
      });
      button.click();
      await new Promise((resolve) => setTimeout(resolve, delay));
      const before = read();
      button.click();
      await Promise.resolve();
      return [before, read()] as const;
    }, delay);
    expect(Math.abs(after.height - before.height), `height after ${delay}ms`).toBeLessThan(1.5);
    expect(after.skeleton, `skeleton after ${delay}ms`).toBeCloseTo(before.skeleton, 1);
    expect(after.content, `content after ${delay}ms`).toBeCloseTo(before.content, 1);
    await settle(page);
  }
});

test('ends on the last state after fast toggling', async ({ page }) => {
  await open(page, 'resizing');
  for (let time = 0; time < 7; time++) {
    await page.getByRole('button', { name: /Finish loading|Load again/ }).click();
    await wait(page, 40);
  }
  await settle(page);
  await expect(page.locator('[data-slot=skeleton-placeholder]')).toHaveCount(0);
  await expect(page.locator(targets.content)).toHaveCount(1);
  await expect(page.locator(targets.box)).not.toHaveAttribute('aria-busy');
  const style = await page.locator(targets.box).evaluate((box) => ({
    height: box.getBoundingClientRect().height,
    content: box.querySelector('p')!.parentElement!.getBoundingClientRect().height,
    animations: box.getAnimations({ subtree: true }).length,
  }));
  expect(style.height).toBe(style.content);
  expect(style.animations).toBe(0);
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('fades without moving or resizing, and stops the pulse', async ({ page }) => {
    await open(page, 'resizing');
    expect(await page.locator('[data-shape]').first().evaluate(animations)).toEqual([]);
    for (const action of [() => finish(page), () => reload(page)]) {
      const recording = await recordMotion(page, { targets, action });
      await expectSmooth(recording, { reducedMotion: true });
      await settle(page);
    }
    expect(await page.locator('[data-shape]').first().evaluate(animations)).toEqual([]);
  });
});

const animations = (element: Element) =>
  element.getAnimations().map((animation) => ({
    name: (animation as CSSAnimation).animationName,
    duration: animation.effect!.getTiming().duration,
    iterations: animation.effect!.getTiming().iterations,
  }));

test('pulses gently, without a seam where the loop starts over', async ({ page }) => {
  await open(page, 'playground');
  const shape = page.locator('[data-shape]');
  expect(await shape.evaluate(animations)).toEqual([
    { name: 'pulse', duration: 2000, iterations: Infinity },
  ]);
  // Every 60Hz frame of one loop and past its end.
  const opacity = await shape.evaluate((element) => {
    const [pulse] = element.getAnimations();
    pulse!.pause();
    return Array.from({ length: 150 }, (_, frame) => {
      pulse!.currentTime = (frame * 1000) / 60;
      return Number(getComputedStyle(element).opacity);
    });
  });
  expect(opacity[0]).toBe(1);
  expect(opacity[60]).toBeCloseTo(0.5, 2);
  expect(opacity[120]).toBeCloseTo(1, 2);
  const steps = opacity.slice(1).map((value, frame) => value - opacity[frame]!);
  expect(Math.max(...steps.map(Math.abs))).toBeLessThan(0.02);
  // It comes to rest where the next loop starts.
  expect(Math.abs(steps[119]!)).toBeLessThan(0.001);
  expect(Math.abs(steps[120]!)).toBeLessThan(0.001);
});

test('announces the loading and is busy only while it lasts', async ({ page }) => {
  await open(page, 'resizing');
  const status = page.getByRole('status');
  await expect(status).toHaveText('Loading');
  await expect(page.locator(targets.box)).toHaveAttribute('aria-busy', 'true');
  await finish(page);
  await expect(status).toHaveText('');
  await expect(page.locator(targets.box)).not.toHaveAttribute('aria-busy');
});

test('keeps focus when what had it starts loading again', async ({ page }) => {
  await open(page, 'resizing');
  await finish(page);
  await settle(page);
  const refresh = page.getByRole('button', { name: 'Refresh' });
  const region = page.getByTestId('region');
  await tabTo(page, refresh);
  await page.keyboard.press('Enter');
  await expect(region).toBeFocused();
  await settle(page);
  await expect(region).toBeFocused();
  // What a browser sends when its window loses focus: the element keeps it.
  await region.dispatchEvent('blur');
  await expect(region).toBeFocused();
  // Leaving it, as this does, takes it out of the focus order again.
  await expectFocusVisible(region);
  await expect(region).not.toHaveAttribute('tabindex');
});

test('shows no ring when the content was reloaded with the pointer', async ({ page }) => {
  await open(page, 'resizing');
  await finish(page);
  await settle(page);
  const region = page.getByTestId('region');
  const rest = await region.evaluate((element) => getComputedStyle(element).boxShadow);
  await page.getByRole('button', { name: 'Refresh' }).click();
  await settle(page);
  expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);
  expect(await region.evaluate((element) => getComputedStyle(element).boxShadow)).toBe(rest);
});

for (const theme of ['light', 'dark'] as const) {
  test(`is accessible loading and loaded (${theme})`, async ({ page }) => {
    await open(page, 'resizing', { theme });
    await expectNoAxeViolations(page);
    await finish(page);
    await settle(page);
    await expectNoAxeViolations(page);
  });
}

test('keeps its shapes in forced colours', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit has no forced colours');
  await open(page, 'shapes', { forcedColors: true });
  for (const shape of await page.locator('[data-shape]').all()) {
    await expect(shape).toHaveCSS('outline-style', 'solid');
    await expect(shape).toHaveCSS('outline-width', '1px');
  }
});

test('has no outline of its own at rest in forced colours', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit has no forced colours');
  await open(page, 'resizing', { forcedColors: true });
  await expect(page.getByTestId('region')).toHaveCSS('outline-style', 'none');
});

const box = async (locator: Locator) => (await locator.boundingBox())!;

/** Each shape is inside its row, and the circle and button kept their size. */
async function expectRowsFit(page: Page) {
  await expectNoHorizontalScroll(page);
  for (const shape of await page.locator('[data-shape]').all()) {
    const inside = await shape.evaluate((element) => {
      const own = element.getBoundingClientRect();
      const row = element.parentElement!.getBoundingClientRect();
      return own.left >= row.left - 0.5 && own.right <= row.right + 0.5 && own.width > 0;
    });
    expect(inside, await shape.getAttribute('data-shape').then(String)).toBe(true);
  }
  const circle = await box(page.locator('[data-shape=circle]'));
  expect([circle.width, circle.height]).toEqual([48, 48]);
}

test('fits in a row', async ({ page }) => {
  await open(page, 'in-a-row');
  await expectRowsFit(page);
});

for (const [name, device] of [
  ['320px', emulate.reflow],
  ['200% zoom', emulate.zoom200],
] as const) {
  test.describe(name, () => {
    test.use(device);
    test('fits', async ({ page }) => {
      await open(page, 'in-a-row');
      await expectRowsFit(page);
      await open(page, 'resizing');
      await expectNoHorizontalScroll(page);
      await finish(page);
      await settle(page);
      await expectNoHorizontalScroll(page);
    });
  });
}

test('mirrors in RTL', async ({ page }) => {
  await open(page, 'in-a-row', { dir: 'rtl' });
  await expectRowsFit(page);
  const circle = await box(page.locator('[data-shape=circle]'));
  const line = await box(page.locator('[data-shape=text]'));
  expect(circle.x).toBeGreaterThan(line.x + line.width);
  // A short line starts at the right.
  await open(page, 'resizing', { dir: 'rtl' });
  const title = await box(page.locator('[data-shape=title]'));
  const full = await box(page.locator('[data-shape=text]'));
  expect(title.x + title.width).toBeCloseTo(full.x + full.width, 0);
});
