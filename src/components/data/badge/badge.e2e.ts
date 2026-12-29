// The badge in real browsers. Not covered here, and why:
// - keyboard, focus, target size, touch: a badge is text, not a control. Nothing
//   in it is focused, pressed or shown on hover.
// - controlled, forms, disabled: it holds no state and no value.
// - swipe, Escape: it has none and opens nothing.
// - axe in both themes: `pnpm test:a11y -g 'Data/Badge$'` covers the stories.
import type { Page } from '@playwright/test';

import {
  emulate,
  expect,
  expectNoHorizontalScroll,
  expectSmooth,
  openStory,
  recordMotion,
  settle,
  systemColor,
  tabSequence,
  test,
  type AnalyzeOptions,
  type Recording,
  type StoryOptions,
} from '../../../test/browser';

const badge = '[data-testid=badge]';
const targets = {
  badge,
  dot: `${badge} > [aria-hidden]`,
  // The label on screen before the change, and the one that replaces it.
  old: `${badge} [data-old]`,
  new: `${badge} > span:last-child > span:not([data-old], [data-mid])`,
  mid: `${badge} [data-mid]`,
};

const open = async (page: Page, story: string, options?: StoryOptions) => {
  await openStory(page, `data-badge--${story}`, options);
  // The theme fades in after the story renders, and the recorder would rewind it.
  await settle(page);
};

// Clicks while things still move, without waiting for them to stop.
const click = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true }).click({ force: true });

/** Marks the label layer on show now, so that a recording can follow it. */
const markOld = (page: Page) =>
  page
    .locator(`${badge} > span:last-child > span:not([inert])`)
    .evaluate((layer) => layer.setAttribute('data-old', ''));

/** Marks the next label layer the moment it is added, before it is recorded. */
const markNext = (page: Page) =>
  page.locator(`${badge} > span:last-child`).evaluate((box) => {
    new MutationObserver((changes, observer) => {
      const layer = changes.flatMap((change) => [...change.addedNodes])[0] as Element | undefined;
      if (!layer) return;
      layer.setAttribute('data-mid', '');
      observer.disconnect();
    }).observe(box, { childList: true });
  });

/** A change of label, watched for an ellipsis on text that has room at rest. */
async function record(
  page: Page,
  action: () => Promise<unknown>,
  options: { truncates?: boolean } = {},
) {
  await markOld(page);
  await page.evaluate((selector) => {
    const worst = { overflow: 0 };
    Object.assign(window, { worst });
    const watch = () => {
      const text = document.querySelector(`${selector} > span:last-child > :not([inert]) > span`);
      if (text) {
        const range = document.createRange();
        range.selectNodeContents(text);
        const over = range.getBoundingClientRect().width - text.getBoundingClientRect().width;
        worst.overflow = Math.max(worst.overflow, over);
      }
      requestAnimationFrame(watch);
    };
    watch();
  }, badge);
  const recording = await recordMotion(page, { targets, action });
  if (!options.truncates) {
    const overflow = await page.evaluate(
      () => (window as unknown as { worst: { overflow: number } }).worst.overflow,
    );
    expect(overflow, 'the label was cut while it changed').toBeLessThan(0.05);
  }
  await page
    .locator(`${badge} [data-old], ${badge} [data-mid]`)
    .evaluateAll((layers) =>
      layers.forEach((layer) => {
        layer.removeAttribute('data-old');
        layer.removeAttribute('data-mid');
      }),
    );
  return recording;
}

// A dot or a second label that the change does not have is no problem.
const smooth = (recording: Recording, options: AnalyzeOptions = {}) => {
  const present = Object.keys(targets).filter((name) =>
    recording.frames.some((frame) => frame.targets[name]),
  );
  const frames = recording.frames.map((frame) => ({
    ...frame,
    targets: Object.fromEntries(present.map((name) => [name, frame.targets[name] ?? null])),
  }));
  const settled = Object.fromEntries(present.map((name) => [name, recording.settled[name] ?? null]));
  expect(present).toContain('badge');
  return expectSmooth({ ...recording, frames, settled }, options);
};

/**
 * For a change that is turned round halfway: things go back by design, so the
 * size of each step is checked instead. Four times slowed, nothing gets this far
 * in one frame unless it snaps.
 */
function expectNoSnap(recording: Recording) {
  const limits = { x: 20, y: 1, width: 20, opacity: 0.3 } as const;
  const snaps: string[] = [];
  for (const name of Object.keys(targets)) {
    recording.frames.forEach((frame, index) => {
      const last = recording.frames[index - 1];
      const now = frame.targets[name];
      const before = last?.targets[name];
      if (!last) return;
      if (!now || !before) {
        const seen = (now ?? before)?.opacity ?? 0;
        if (seen > 0.3) snaps.push(`${name} came or went at opacity ${seen} in frame ${index}`);
        return;
      }
      // A dropped frame covers the ground of several.
      const frames = Math.max(1, (frame.time - last.time) / 17);
      for (const [property, limit] of Object.entries(limits)) {
        const key = property as keyof typeof limits;
        if (key !== 'opacity' && before.opacity < 0.05) continue;
        const step = Math.abs(now[key] - before[key]);
        if (step > limit * frames) snaps.push(`${name} ${key} by ${step} in frame ${index}`);
      }
    });
  }
  expect(snaps).toEqual([]);
}

test('is not a Tab stop', async ({ page }) => {
  await open(page, 'motion');
  expect(await tabSequence(page, 3)).toEqual([
    'button "Next status"',
    'button "Toggle dot"',
    'button "Next style"',
  ]);
});

for (const dir of ['ltr', 'rtl'] as const) {
  test.describe(dir, () => {
    test('puts the dot before the label', async ({ page }) => {
      await open(page, 'motion', { dir });
      const dot = (await page.locator(targets.dot).boundingBox())!;
      const label = (await page.locator(badge).getByText('Pending').boundingBox())!;
      const gap =
        dir === 'ltr' ? label.x - (dot.x + dot.width) : dot.x - (label.x + label.width);
      expect(gap).toBeCloseTo(6, 0);
    });

    test('cross-fades the label and eases the width', async ({ page }) => {
      await open(page, 'motion', { dir });
      // Pending to Building, on to a longer label without a dot, and back.
      for (let change = 0; change < 3; change++) {
        await smooth(await record(page, () => click(page, 'Next status')));
      }
    });

    test('slides the dot out and in', async ({ page }) => {
      await open(page, 'motion', { dir });
      await smooth(await record(page, () => click(page, 'Toggle dot')));
      await expect(page.locator(targets.dot)).toHaveCount(0);
      await smooth(await record(page, () => click(page, 'Toggle dot')));
      await expect(page.locator(targets.dot)).toHaveCount(1);
    });

    test('shrinks and grows a label that does not fit', async ({ page }) => {
      await open(page, 'long-label', { dir });
      for (let change = 0; change < 2; change++) {
        await smooth(
          await record(page, () => click(page, 'Toggle the long label'), { truncates: true }),
        );
      }
    });
  });
}

test('turns a change of label round halfway', async ({ page }) => {
  await open(page, 'long-label');
  const toggle = () => click(page, 'Toggle the long label');
  expectNoSnap(
    await record(
      page,
      async () => {
        await toggle();
        await page.waitForTimeout(120);
        await toggle();
      },
      { truncates: true },
    ),
  );
  await expect(page.locator(`${badge} > span:last-child > span`)).toHaveCount(1);
});

test('takes a third label while the first is still fading', async ({ page }) => {
  await open(page, 'motion');
  await click(page, 'Next status');
  await click(page, 'Next status');
  await settle(page);
  expectNoSnap(
    await record(page, async () => {
      await markNext(page);
      await click(page, 'Next status');
      await page.waitForTimeout(120);
      await click(page, 'Next status');
    }),
  );
  await expect(page.locator(`${badge} > span:last-child > span`)).toHaveText(['Building']);
});

test('turns the dot round halfway', async ({ page }) => {
  await open(page, 'motion');
  expectNoSnap(
    await record(page, async () => {
      await click(page, 'Toggle dot');
      await page.waitForTimeout(100);
      await click(page, 'Toggle dot');
    }),
  );
  await expect(page.locator(targets.dot)).toHaveCSS('width', '6px');
});

test('keeps its height while the label empties and fills', async ({ page }) => {
  await open(page, 'playground', { args: { dot: true } });
  const root = '#storybook-root > span';
  for (const children of ['', 'Badge']) {
    const recording = await recordMotion(page, {
      targets: { badge: root, label: `${root} > span:last-child` },
      action: () =>
        page.evaluate((label) => {
          const preview = (
            window as unknown as {
              __STORYBOOK_PREVIEW__: { channel: { emit: (...args: unknown[]) => void } };
            }
          ).__STORYBOOK_PREVIEW__;
          preview.channel.emit('updateStoryArgs', {
            storyId: 'data-badge--playground',
            updatedArgs: { children: label },
          });
        }, children),
    });
    await expectSmooth(recording);
    const heights = new Set(recording.frames.map((frame) => frame.targets.label!.height));
    expect([...heights]).toEqual([16]);
  }
});

test('fades the outline in and out', async ({ page }) => {
  await open(page, 'motion');
  const border = () =>
    page.locator(badge).evaluate((element) => {
      const running = element
        .getAnimations()
        .find((animation) => (animation as CSSTransition).transitionProperty === 'border-top-color');
      if (!running) return null;
      running.pause();
      running.currentTime = 0;
      const colour = getComputedStyle(element).borderTopColor;
      running.play();
      return colour;
    });
  const clear = /(rgba\(.*, 0\)|\/ 0\))$/;
  // Soft to solid keeps it clear; solid to outline fades it in from there.
  await click(page, 'Next style');
  await settle(page);
  await expect(page.locator(badge)).toHaveCSS('border-top-color', clear);
  await click(page, 'Next style');
  expect(await border()).toMatch(clear);
  await settle(page);
  await expect(page.locator(badge)).not.toHaveCSS('border-top-color', clear);
});

test('cross-fades a label of icon and text', async ({ page }) => {
  await open(page, 'element-label');
  for (let change = 0; change < 2; change++) {
    await smooth(await record(page, () => click(page, 'Toggle the result'), { truncates: true }));
  }
});

test('eases the pixel an outline adds on each side', async ({ page }) => {
  await open(page, 'motion');
  // To solid, so that the next change is to outline.
  await click(page, 'Next style');
  await settle(page);
  const recording = await recordMotion(page, {
    targets: { badge },
    action: () => click(page, 'Next style'),
  });
  const widths = recording.frames.map((frame) => frame.targets.badge!.width);
  const [from, to] = [widths[0]!, widths.at(-1)!];
  expect(to - from).toBeCloseTo(2, 1);
  expect(widths.filter((width) => width > from + 0.2 && width < to - 0.2).length).toBeGreaterThan(3);
});

test('does not grow from nothing as a hidden place is shown', async ({ page }) => {
  await open(page, 'motion');
  const line = page.locator(badge).locator('..');
  await line.evaluate((element) => (element.style.display = 'none'));
  // Lets the badge notice that it is gone.
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  // Shown and given a new label in one go.
  const widths = await line.evaluate((element) => {
    element.style.display = '';
    [...document.querySelectorAll('button')]
      .find((button) => button.textContent === 'Next status')!
      .click();
    const badge = element.querySelector('[data-testid=badge]')!;
    return new Promise<number[]>((resolve) => {
      const seen: number[] = [];
      const watch = () => {
        seen.push(badge.getBoundingClientRect().width);
        if (seen.length < 30) requestAnimationFrame(watch);
        else resolve(seen);
      };
      // From the first frame: the change is committed by then.
      requestAnimationFrame(watch);
    });
  });
  expect(new Set(widths.map(Math.round)), widths.join(' ')).toHaveProperty('size', 1);
});

test('stays on the baseline of the text around it', async ({ page }) => {
  await open(page, 'motion');
  const top = async () => (await page.locator(badge).boundingBox())!.y;
  const before = await top();
  for (const name of ['Toggle dot', 'Next status', 'Next status', 'Next style']) {
    await click(page, name);
    await settle(page);
    expect(await top(), name).toBeCloseTo(before, 1);
  }
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('changes the label and the dot with fades alone', async ({ page }) => {
    await open(page, 'motion', { reducedMotion: true });
    const change = (name: string) => record(page, () => click(page, name), { truncates: true });
    await smooth(await change('Next status'), { reducedMotion: true });
    // A longer label loses the dot at once: the width steps when the label is
    // replaced, and again when the dot has faded.
    const both = await change('Next status');
    await smooth(both, { reducedMotion: true, ignore: ['moved'] });
    const widths = new Set(both.frames.map((frame) => frame.targets.badge!.width));
    expect(widths.size).toBeLessThanOrEqual(3);
    for (const name of ['Toggle dot', 'Toggle dot']) {
      await smooth(await change(name), { reducedMotion: true });
    }
  });

  test('keeps the width of the dot while it fades out', async ({ page }) => {
    await open(page, 'motion', { reducedMotion: true });
    const recording = await record(page, () => click(page, 'Toggle dot'), { truncates: true });
    const fading = recording.frames
      .map((frame) => frame.targets.dot)
      .filter((dot) => dot && dot.opacity > 0.05 && dot.opacity < 0.95);
    expect(fading.length).toBeGreaterThan(3);
    for (const dot of fading) expect(dot!.width).toBeCloseTo(6, 1);
  });
});

test.describe('content', () => {
  test('keeps its shape whatever it holds', async ({ page }) => {
    await open(page, 'content');
    const size = async (id: string) => (await page.getByTestId(id).boundingBox())!;
    expect(await size('empty')).toMatchObject({ width: 20, height: 24 });
    expect(await size('empty-dot')).toMatchObject({ width: 32, height: 24 });
    for (const id of ['letter', 'number', 'elements', 'icon', 'word', 'inline']) {
      expect((await size(id)).height, id).toBe(24);
    }
    expect((await size('word')).width).toBeLessThanOrEqual(360);
  });

  test('keeps the spaces between parts, and an icon in the line', async ({ page }) => {
    await open(page, 'content');
    await expect(page.getByTestId('elements')).toHaveText('3 seats', { useInnerText: true });
    const icon = (await page.getByTestId('icon').locator('svg').boundingBox())!;
    const pill = (await page.getByTestId('icon').boundingBox())!;
    expect(Math.abs(icon.y + icon.height / 2 - (pill.y + pill.height / 2))).toBeLessThan(1.5);
  });
});

for (const [name, settings] of Object.entries({
  '200% zoom': emulate.zoom200,
  '320px width': emulate.reflow,
})) {
  test.describe(name, () => {
    test.use(settings);

    test('fits every story, in both directions', async ({ page }) => {
      for (const story of ['variants', 'examples', 'long-label', 'content', 'motion']) {
        for (const dir of ['ltr', 'rtl'] as const) {
          await open(page, story, { dir });
          await expectNoHorizontalScroll(page);
        }
      }
    });
  });
}

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('keeps the pill and the dot', async ({ page }) => {
    await open(page, 'variants', { forcedColors: true });
    const text = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement('span'));
      probe.style.color = 'CanvasText';
      return getComputedStyle(probe).color;
    });
    const pills = page.locator('#storybook-root .rounded-control');
    await expect(pills).toHaveCount(18);
    for (const pill of await pills.all()) await expect(pill).toHaveCSS('border-top-color', text);

    await open(page, 'examples', { forcedColors: true });
    const dots = page.locator('#storybook-root [data-slot=label-dot]');
    await expect(dots).toHaveCount(6);
    for (const dot of await dots.all()) await expect(dot).toHaveCSS('background-color', text);
  });
});

test.describe('dots of their own colour', () => {
  const first = '[data-testid=Design]';
  const dot = `${first} [data-slot=label-dot]`;

  test('are painted in it, and slide out and in', async ({ page }) => {
    await openStory(page, 'data-badge--custom-dot');
    await settle(page);
    await expect(page.locator(dot)).toHaveCSS('background-color', 'rgb(217, 70, 239)');
    await expect(page.locator(dot)).toHaveCSS('width', '6px');
    await expect(page.locator(dot)).toHaveCSS('height', '6px');
    for (const count of [0, 1]) {
      const recording = await recordMotion(page, {
        targets: { badge: first, dot: `${first} > [aria-hidden]` },
        action: () => click(page, 'Show colours'),
      });
      await expectSmooth(recording);
      await expect(page.locator(dot)).toHaveCount(count);
    }
  });

  test.describe('in forced colours', () => {
    test.use(emulate.forcedColors);
    test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

    test('are drawn in the text colour', async ({ page }) => {
      await openStory(page, 'data-badge--custom-dot', { forcedColors: true });
      await expect(page.locator(dot)).toHaveCSS(
        'background-color',
        await systemColor(page, 'CanvasText'),
      );
    });
  });
});
