// The loading line of every field (rules.md, "Loading fields").
import type { Locator, Page } from '@playwright/test';

import {
  emulate,
  expect,
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  expectSmooth,
  openStory,
  recordMotion,
  settle,
  systemColor,
  test,
  type AnalyzeOptions,
} from '../../../test/browser';

const names = [
  'text',
  'password',
  'textarea',
  'select',
  'tags',
  'wrapped',
  'group',
  'validating',
] as const;

const line = (name: string) => `[data-testid=${name}] [data-field-loading]`;
const lines = Object.fromEntries(names.map((name) => [name, line(name)]));

/** The box that draws the border of the field. */
const edge = (page: Page, name: string) =>
  page.locator(`[data-testid=${name}] :is(textarea, [data-field-control])`).first();

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const toggleLoading = (page: Page) => button(page, 'Toggle loading').click();

const boxOf = async (locator: Locator) => (await locator.boundingBox())!;

/** How far the line is from each side of its field. */
async function insets(page: Page, name: string) {
  const field = await boxOf(edge(page, name));
  const box = await boxOf(page.locator(line(name)));
  return {
    left: box.x - field.x,
    right: field.x + field.width - (box.x + box.width),
    bottom: field.y + field.height - (box.y + box.height),
    height: box.height,
    width: box.width,
  };
}

/** Where the text of an input starts and ends, from each side of its field. */
async function textInsets(page: Page, name: string, input: string) {
  const field = await boxOf(edge(page, name));
  const text = await page.locator(`[data-testid=${name}] ${input}`).evaluate((element) => {
    const box = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      start: box.left + parseFloat(style.paddingLeft),
      end: box.right - parseFloat(style.paddingRight),
    };
  });
  return { left: text.start - field.x, right: field.x + field.width - text.end };
}

test('sits 5px above the edge and 24px in, in every size and state', async ({ page }) => {
  await openStory(page, 'forms-field-loading--states');
  for (const size of ['sm', 'md', 'lg', 'textarea']) {
    for (const state of ['resting', 'focused', 'error']) {
      const found = await insets(page, `${size}-${state}`);
      expect(found.left, `${size} ${state}`).toBeCloseTo(24, 1);
      expect(found.right, `${size} ${state}`).toBeCloseTo(24, 1);
      expect(found.bottom, `${size} ${state}`).toBeCloseTo(5, 1);
      expect(found.height, `${size} ${state}`).toBeCloseTo(2, 1);
    }
  }
});

for (const dir of ['ltr', 'rtl'] as const) {
  test(`a 35% segment crosses it in 1.4s, ${dir}`, async ({ page }) => {
    await openStory(page, 'forms-field-loading--states', { dir });
    const track = page.locator(line('md-resting'));
    const at = (time: number) =>
      track.evaluate((element, time) => {
        const segment = element.firstElementChild!;
        const [animation] = segment.getAnimations();
        animation!.pause();
        animation!.currentTime = time;
        const outer = element.getBoundingClientRect();
        const inner = segment.getBoundingClientRect();
        return {
          share: inner.width / outer.width,
          left: (inner.left - outer.left) / outer.width,
          ...animation!.effect!.getComputedTiming(),
        };
      }, time);

    const start = await at(0);
    expect(start.duration).toBe(1400);
    expect(start.iterations).toBe(Infinity);
    expect(start.share).toBeCloseTo(0.35, 2);
    // Off one end, then across, then off the other.
    const ends = dir === 'ltr' ? [-0.35, 1] : [1, -0.35];
    expect(start.left).toBeCloseTo(ends[0]!, 2);
    expect((await at(1399.9)).left).toBeCloseTo(ends[1]!, 2);
    expect((await at(700)).left).toBeCloseTo(0.325, 2);
  });
}

/**
 * How far the segment goes on each 60Hz frame of two passes, in average frames.
 * The animation is set to each moment in turn, so no frame is skipped on a busy
 * machine.
 */
function speedPerFrame(page: Page, name: string) {
  return page.locator(`${line(name)} > span`).evaluate((segment) => {
    const [animation] = segment.getAnimations();
    animation!.pause();
    // 84 frames a pass, and the segment goes 135% of the line in each.
    const average = (segment.parentElement!.getBoundingClientRect().width * 1.35) / 84;
    const places: number[] = [];
    for (let frame = 0; frame <= 168; frame++) {
      animation!.currentTime = (frame * 1000) / 60;
      places.push(segment.getBoundingClientRect().left);
    }
    animation!.play();
    // Where one pass ends and the next begins it is off the line, at the other end.
    return places
      .slice(1)
      .map((place, index) => Math.abs(place - places[index]!) / average)
      .filter((_, index) => index % 84 !== 83);
  });
}

for (const dir of ['ltr', 'rtl'] as const) {
  test(`speeds up and slows down on its way, without a seam, ${dir}`, async ({ page }) => {
    await openStory(page, 'forms-field-loading--states', { dir });
    const speeds = await speedPerFrame(page, 'md-resting');
    expect(Math.min(...speeds)).toBeGreaterThan(0.42);
    expect(Math.min(...speeds)).toBeLessThan(0.5);
    expect(Math.max(...speeds)).toBeGreaterThan(1.5);
    expect(Math.max(...speeds)).toBeLessThan(1.58);
    // It swells and eases: no step from one frame to the next is a jump.
    const changes = speeds.slice(1).map((speed, index) => Math.abs(speed - speeds[index]!));
    expect(Math.max(...changes)).toBeLessThan(0.08);
    // The last frame of a pass moves as the first of the next does.
    expect(speeds[82]!).toBeCloseTo(speeds[83]!, 1);
  });

  test(`crosses steadily under reduced motion, ${dir}`, async ({ page }) => {
    await openStory(page, 'forms-field-loading--states', { dir, reducedMotion: true });
    for (const speed of await speedPerFrame(page, 'md-resting')) expect(speed).toBeCloseTo(1, 1);
    const segment = page.locator(`${line('md-resting')} > span`);
    await expect(segment).toHaveCSS('animation-direction', dir === 'ltr' ? 'normal' : 'reverse');
    const x = () => segment.evaluate((element) => element.getBoundingClientRect().x);
    const first = await x();
    await page.waitForTimeout(200);
    expect(await x()).not.toBe(first);
  });
}

test('lets every click through to the field', async ({ page }) => {
  await openStory(page, 'forms-field-loading--toggle');
  await toggleLoading(page);
  await settle(page);
  const clickOn = async (name: string) => {
    // The mouse reaches only what is in the window.
    await page.locator(line(name)).scrollIntoViewIfNeeded();
    const box = await boxOf(page.locator(line(name)));
    await page.mouse.click(box.x + box.width / 2, box.y + 1);
  };
  for (const name of ['text', 'password', 'textarea', 'tags', 'group']) {
    await clickOn(name);
    await expect(page.locator(`[data-testid=${name}] :is(input, textarea)`).first()).toBeFocused();
  }
  await clickOn('select');
  await expect(page.getByRole('listbox')).toBeVisible();
});

test('fades in and out in every field, and nothing moves or resizes', async ({ page }) => {
  await openStory(page, 'forms-field-loading--toggle');
  const layout = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('[data-testid], input, textarea, [data-field-control]')].map(
        (element) => {
          const { x, y, width, height } = element.getBoundingClientRect();
          return [x, y, width, height].map(Math.round).join(' ');
        },
      ),
    );
  const resting = await layout();

  await expectSmooth(
    await recordMotion(page, { targets: lines, action: () => toggleLoading(page) }),
  );
  await settle(page);
  expect(await layout()).toEqual(resting);
  for (const name of names) {
    await expect(page.locator(line(name))).toHaveCount(1);
    await expect(page.locator(line(name))).toHaveCSS('opacity', '1');
  }

  await expectSmooth(
    await recordMotion(page, { targets: lines, action: () => toggleLoading(page) }),
  );
  await expect(page.locator('[data-field-loading]')).toHaveCount(0);
  expect(await layout()).toEqual(resting);
});

test('marks the control busy, and the search field of a select', async ({ page }) => {
  await openStory(page, 'forms-field-loading--toggle');
  await toggleLoading(page);
  await expect(page.locator('[aria-busy=true]')).toHaveCount(names.length);
  await page.getByRole('combobox', { name: 'City' }).click();
  const search = page.getByRole('searchbox', { name: 'Search…' });
  await expect(search).toHaveAttribute('aria-busy', 'true');
  await settle(page);
  const found = await search.evaluate((input) => {
    const box = input.parentElement!;
    const outer = box.getBoundingClientRect();
    const inner = box.querySelector('[data-field-loading]')!.getBoundingClientRect();
    return [inner.left - outer.left, outer.right - inner.right, outer.bottom - inner.bottom];
  });
  expect(found.map(Math.round)).toEqual([24, 24, 5]);
});

test('never has scrolled text of a textarea behind it', async ({ page }) => {
  await openStory(page, 'forms-field-loading--toggle');
  await toggleLoading(page);
  const textarea = page.locator('[data-testid=textarea] textarea');
  const box = await boxOf(page.locator(line('textarea')));
  for (const top of [0, 40, 1000]) {
    // Where the textarea stops drawing its text.
    const clip = await textarea.evaluate((element, top) => {
      element.scrollTop = top;
      return element.getBoundingClientRect().top + element.clientTop + element.clientHeight;
    }, top);
    expect(clip).toBeLessThanOrEqual(box.y - 2);
  }
});

test('spans the text between addons and follows them', async ({ page }) => {
  await openStory(page, 'forms-field-loading--toggle');
  await toggleLoading(page);
  await settle(page);

  for (let turn = 0; turn < 2; turn++) {
    // Every painted frame of the fold. Not recordMotion: it moves the addon on
    // after the script that keeps the line with it has run for that frame.
    const frames = page.evaluate(
      () =>
        new Promise<{ off: number; at: number }[]>((resolve) => {
          const field = document.querySelector('[data-testid=group] [data-field-control]')!;
          const text = field.querySelector('input')!;
          const line = field.querySelector('[data-field-loading]')!;
          const found: { off: number; at: number }[] = [];
          const until = performance.now() + 800;
          const sample = () => {
            const style = getComputedStyle(text);
            const outer = field.getBoundingClientRect();
            const inner = text.getBoundingClientRect();
            const start = inner.left + parseFloat(style.paddingLeft) - outer.left;
            const end = outer.right - inner.right + parseFloat(style.paddingRight);
            const box = line.getBoundingClientRect();
            found.push({
              off: Math.max(
                Math.abs(box.left - outer.left - Math.max(start, 24)),
                Math.abs(outer.right - box.right - Math.max(end, 24)),
              ),
              at: box.left,
            });
            if (performance.now() < until) requestAnimationFrame(sample);
            else resolve(found);
          };
          requestAnimationFrame(sample);
        }),
    );
    await button(page, 'Toggle prefix').click();
    const recorded = await frames;
    expect(Math.max(...recorded.map((frame) => frame.off))).toBeLessThan(0.5);
    // It got there on the way, not at once.
    expect(new Set(recorded.map((frame) => Math.round(frame.at))).size).toBeGreaterThan(3);
  }
});

test('spans the text after the tags, and the whole field once they wrap', async ({ page }) => {
  await openStory(page, 'forms-field-loading--toggle');
  await toggleLoading(page);
  await settle(page);
  const found = async () => {
    const { left, right, bottom } = await insets(page, 'tags');
    return [left, right, bottom].map(Math.round);
  };
  const oneLine = async () => {
    const text = await textInsets(page, 'tags', 'input');
    return [Math.round(Math.max(text.left, 24)), 24, 5];
  };
  expect(await found()).toEqual(await oneLine());
  // Wrapped tags stay above the line.
  expect(await insets(page, 'wrapped').then(({ left, right }) => [left, right])).toEqual([24, 24]);

  const input = page.locator('[data-testid=tags] input').first();
  const targets = { line: line('tags') };
  await input.focus();
  // Accessibility pushes the input on to a second line.
  for (const tag of ['Accessibility', 'Onboarding']) {
    await input.fill(tag);
    await expectSmooth(await recordMotion(page, { targets, action: () => input.press('Enter') }));
    await settle(page);
  }
  await expect.poll(found).toEqual([24, 24, 5]);

  await expectSmooth(
    await recordMotion(page, {
      targets,
      action: async () => {
        await input.press('Backspace');
        await input.press('Backspace');
      },
    }),
    // The second removal overtakes the first.
    { ignore: ['jitter', 'backward'] } satisfies AnalyzeOptions,
  );
  await settle(page);
  await expect.poll(found).toEqual(await oneLine());
});

test('is accessible in the dark', async ({ page }) => {
  await openStory(page, 'forms-field-loading--toggle', { theme: 'dark' });
  await toggleLoading(page);
  await settle(page);
  await expectNoAxeViolations(page);
});

for (const [name, options] of [
  ['320px', emulate.reflow],
  ['200% zoom', emulate.zoom200],
] as const) {
  test.describe(name, () => {
    test.use(options);

    test('keeps every line inside its field', async ({ page }) => {
      await openStory(page, 'forms-field-loading--toggle');
      await toggleLoading(page);
      await settle(page);
      await expectNoHorizontalScroll(page);
      for (const field of names) {
        const found = await insets(page, field);
        expect(found.width, field).toBeGreaterThanOrEqual(30);
        expect(Math.min(found.left, found.right), field).toBeGreaterThanOrEqual(11);
        expect(found.bottom, field).toBeCloseTo(5, 0);
      }
    });
  });
}

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('draws the line in the highlight colour', async ({ page }) => {
    await openStory(page, 'forms-field-loading--states');
    await expect(page.locator(`${line('md-resting')} > span`)).toHaveCSS(
      'background-color',
      await systemColor(page, 'Highlight'),
    );
  });
});
