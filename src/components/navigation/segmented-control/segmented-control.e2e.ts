import type { Locator, Page } from '@playwright/test';

import {
  emulate,
  expect,
  expectFocusVisible,
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  expectSmooth,
  expectTargetSize,
  openStory,
  pressTab,
  recordMotion,
  settle,
  tabTo,
  test,
  type AnalyzeOptions,
  type Recording,
} from '../../../test/browser';

const story = (name: string) => `navigation-segmentedcontrol--${name}`;
const periods = ['Day', 'Week', 'Month', 'Year'];
const themes = ['light', 'dark'] as const;

const group = (page: Page, name: string) => page.getByRole('radiogroup', { name, exact: true });
const segment = (parent: Page | Locator, name: string) =>
  parent.getByRole('radio', { name, exact: true });
const pillOf = (parent: Locator) => parent.locator(':scope > span[aria-hidden]');

const pill = '[role=radiogroup] > span[aria-hidden]';
/** The two controls of the Motion story: full width and hugging its labels. */
const both = {
  full: '[aria-label=Full] > span[aria-hidden]',
  fullChecked: '[aria-label=Full] > [data-checked]',
  hug: '[aria-label=Hug] > span[aria-hidden]',
  hugChecked: '[aria-label=Hug] > [data-checked]',
};

// A change of mind halfway goes back the way it came, on purpose, and may pass
// the segment it ends up on. Jumps and a wrong last frame still fail.
const reversed: AnalyzeOptions = { ignore: ['jitter', 'backward', 'overshoot'] };

const press = (page: Page, name: string) => () => page.getByRole('button', { name }).click();

/** The pill covers the selected segment, to the pixel `offset*` rounds to. */
async function expectPillOn(control: Locator, name: string) {
  await settle(control.page());
  await expect(segment(control, name)).toBeChecked();
  await expect
    .poll(async () => {
      const a = await pillOf(control).boundingBox();
      const b = await segment(control, name).boundingBox();
      if (!a || !b) return Infinity;
      return Math.max(...(['x', 'y', 'width', 'height'] as const).map((k) => Math.abs(a[k] - b[k])));
    })
    .toBeLessThanOrEqual(1);
}

/**
 * On every frame, not only once settled, the pill is on the selected segment.
 * The recorder reads a frame before the resize observer has moved the pill for
 * it, so being where the segment was one frame earlier still counts;
 * `expectPillPainted` checks what reaches the screen.
 */
function expectPillStaysOnLabel(recording: Recording, which: 'full' | 'hug' | 'pill') {
  const apart = recording.frames.flatMap((frame, index) => {
    const a = frame.targets[which];
    if (!a || !frame.targets[`${which}Checked`]) return [];
    const near = [frame, recording.frames[index - 1]].some((other) => {
      const b = other?.targets[`${which}Checked`];
      return b && Math.max(Math.abs(a.x - b.x), Math.abs(a.width - b.width)) <= 1;
    });
    const b = frame.targets[`${which}Checked`]!;
    return near ? [] : [`frame ${index}: pill ${a.x},${a.width} label ${b.x},${b.width}`];
  });
  expect(apart).toEqual([]);
}

/**
 * How far the pill is from the selected segment in the frames that are painted,
 * while the action runs: an observer made after the component's one is called
 * after it, with the layout the frame is drawn from.
 */
async function paintedGap(control: Locator, action: () => Promise<unknown>) {
  const handle = await control.evaluateHandle((track) => {
    const seen = { worst: 0, frames: 0 };
    const observer = new ResizeObserver(() => {
      const pill = track.querySelector(':scope > span[aria-hidden]');
      const checked = track.querySelector('[data-checked]:not([data-leaving])');
      if (!pill || !checked) return;
      const a = pill.getBoundingClientRect();
      const b = checked.getBoundingClientRect();
      seen.worst = Math.max(seen.worst, Math.abs(a.x - b.x), Math.abs(a.width - b.width));
      seen.frames += 1;
    });
    for (const node of [track, ...track.querySelectorAll('[role=radio]')]) {
      observer.observe(node, { box: 'border-box' });
    }
    return seen;
  });
  await action();
  await settle(control.page());
  return handle.jsonValue();
}

const without = (recording: Recording, name: string): Recording => ({
  ...recording,
  frames: recording.frames.map((frame) => {
    const targets = { ...frame.targets };
    delete targets[name];
    return { ...frame, targets };
  }),
});

/** Computed styles on every frame while the action runs. */
async function framesOf(
  element: Locator,
  property: string,
  action: () => Promise<unknown>,
  pseudo?: string,
) {
  const handle = await element.evaluateHandle(
    (node, [name, part]) => {
      const frames: string[] = [];
      const tick = () => {
        frames.push(getComputedStyle(node, part).getPropertyValue(name!));
        if (frames.length < 60) requestAnimationFrame(tick);
      };
      tick();
      return frames;
    },
    [property, pseudo] as const,
  );
  await action();
  await element.page().waitForFunction((frames) => frames.length >= 60, handle);
  return handle.jsonValue();
}

/** Colour changes last long enough to be sampled. */
const slowTokens = (page: Page) =>
  page.evaluate(() => {
    for (const name of ['quick', 'base']) {
      document.documentElement.style.setProperty(`--lurt-duration-${name}`, '500ms');
    }
  });

const gradual = (frames: string[], label: string) =>
  expect(new Set(frames).size, `${label} changes in steps`).toBeGreaterThan(4);

test.describe('motion', () => {
  for (const size of ['sm', 'md', 'lg']) {
    test(`the pill slides between segments, ${size}`, async ({ page }) => {
      await openStory(page, story('playground'), { args: { size } });
      const control = group(page, 'Period');
      for (const next of ['Month', 'Day', 'Year', 'Week']) {
        await expectSmooth(
          await recordMotion(page, {
            targets: { pill },
            action: () => segment(control, next).click(),
          }),
        );
        await expectPillOn(control, next);
      }
    });
  }

  test('turns back halfway and takes rapid changes of mind', async ({ page }) => {
    await openStory(page, story('playground'));
    const control = group(page, 'Period');
    for (const [names, pause] of [
      [['Year', 'Day'], 200],
      [['Year', 'Day', 'Month', 'Week', 'Year', 'Day'], 60],
      [['Month', 'Month', 'Year', 'Year', 'Week'], 20],
    ] as const) {
      const recording = await recordMotion(page, {
        targets: { pill },
        action: async () => {
          for (const name of names) {
            await segment(control, name).click();
            await page.waitForTimeout(pause);
          }
        },
      });
      await expectSmooth(recording, reversed);
      await expectPillOn(control, names.at(-1)!);
    }
  });

  test('follows held-down arrow keys', async ({ page }) => {
    await openStory(page, story('playground'));
    const control = group(page, 'Period');
    await tabTo(page, segment(control, 'Week'));
    const recording = await recordMotion(page, {
      targets: { pill },
      action: async () => {
        for (let index = 0; index < 7; index++) await page.keyboard.press('ArrowRight');
      },
    });
    // It wraps around from the last segment to the first.
    await expectSmooth(recording, reversed);
    await expectPillOn(control, 'Day');
  });

  test('is smooth at the real speed', async ({ page }) => {
    await openStory(page, story('playground'));
    const control = group(page, 'Period');
    const recording = await recordMotion(page, {
      targets: { pill },
      slowDown: 1,
      action: () => segment(control, 'Year').click(),
    });
    await expectSmooth(recording);
    await expectPillOn(control, 'Year');
  });

  test('labels and the hover fill change colour gradually', async ({ page }) => {
    await openStory(page, story('playground'));
    await slowTokens(page);
    const control = group(page, 'Period');
    const week = segment(control, 'Week');
    const month = segment(control, 'Month');

    gradual(await framesOf(month, 'background-color', () => month.hover(), '::before'), 'hover in');
    await settle(page);
    gradual(await framesOf(month, 'color', () => month.click()), 'the new label');
    await settle(page);
    gradual(await framesOf(month, 'color', () => week.click()), 'the old label');
    await settle(page);
    gradual(await framesOf(week, 'color', () => month.click()), 'the deselected label');
    await settle(page);
    gradual(
      await framesOf(month, 'background-color', () => page.mouse.move(600, 500), '::before'),
      'hover out',
    );
  });

  test('the focus ring eases in', async ({ page }) => {
    await openStory(page, story('playground'));
    await slowTokens(page);
    const week = segment(page, 'Week');
    gradual(await framesOf(week, 'box-shadow', () => pressTab(page)), 'focus ring');
  });

  test('the pill fades with a cleared selection, and returns in place', async ({ page }) => {
    await openStory(page, story('motion'));
    const control = group(page, 'Full');
    const targets = { pill: both.full };

    // The first selection of a control that started without one.
    const first = await recordMotion(page, { targets, action: press(page, 'Set Day') });
    await expectSmooth(first);
    expect(first.frames.some(({ targets: t }) => t.pill && t.pill.opacity < 0.5)).toBe(true);
    await expectPillOn(control, 'Day');

    await expectSmooth(await recordMotion(page, { targets, action: press(page, 'Set None') }));
    await expect(pillOf(control)).toHaveCSS('opacity', '0');

    // Back somewhere else: it fades in there instead of sliding from the old place.
    const again = await recordMotion(page, { targets, action: press(page, 'Set Year') });
    await expectSmooth(again);
    const seen = again.frames.flatMap(({ targets: t }) =>
      t.pill && t.pill.opacity > 0.05 ? [t.pill] : [],
    );
    expect(new Set(seen.map((sample) => Math.round(sample.x))).size).toBe(1);
    await expectPillOn(control, 'Year');

    // And turns round halfway through the fade.
    const turned = await recordMotion(page, {
      targets,
      action: async () => {
        await press(page, 'Set None')();
        await page.waitForTimeout(150);
        await press(page, 'Set Year')();
      },
    });
    await expectSmooth(turned, reversed);
    await expectPillOn(control, 'Year');
  });

  test('the pill stays with its label when the layout changes', async ({ page }) => {
    await openStory(page, story('motion'));
    await press(page, 'Set Day')();
    await settle(page);
    for (const name of [
      'Toggle first segment',
      'Toggle first segment',
      'Toggle long label',
      'Toggle long label',
      'Toggle width',
      'Toggle width',
    ]) {
      const recording = await recordMotion(page, { targets: both, action: press(page, name) });
      expectPillStaysOnLabel(recording, 'full');
      expectPillStaysOnLabel(recording, 'hug');
    }
    await expectPillOn(group(page, 'Full'), 'Day');
    await expectPillOn(group(page, 'Hug'), 'Week');
    // A change of selection still slides afterwards.
    const slide = await recordMotion(page, {
      targets: { pill: both.full },
      action: press(page, 'Set Year'),
    });
    expect(new Set(slide.frames.map(({ targets: t }) => Math.round(t.pill!.x))).size).toBeGreaterThan(
      5,
    );
  });

  for (const [label, name] of [
    ['full width', 'Full'],
    ['hugging', 'Hug'],
  ] as const) {
    test(`a segment grows in and folds away, ${label}`, async ({ page }) => {
      await openStory(page, story('motion'));
      await press(page, 'Set Day')();
      await settle(page);
      const of = (rest: string) => `[aria-label=${name}] > ${rest}`;
      const targets = {
        track: `[aria-label=${name}]`,
        // The segment, then the copy that leaves in its place.
        extra: of('[data-segment=Hour]'),
        neighbour: of('[data-segment=Month]'),
        pillChecked: of('[data-checked]'),
        pill: of('span[aria-hidden]'),
      };
      const widths: number[] = [];
      for (let step = 0; step < 2; step++) {
        const recording = await recordMotion(page, {
          targets,
          action: press(page, 'Toggle first segment'),
        });
        // The pill is judged by the segment it is on: read a frame late, its
        // steps are uneven wherever the frames are.
        await expectSmooth(evenly(without(recording, 'pill')));
        const seen = recording.frames.flatMap(({ targets: t }) => (t.extra ? [t.extra] : []));
        widths.push(new Set(seen.map((sample) => Math.round(sample.width))).size);
        expectPillStaysOnLabel(recording, 'pill');
      }
      for (const count of widths) expect(count).toBeGreaterThan(8);
      await expect(page.locator('[data-leaving]')).toHaveCount(0);
      await expect(page.locator('[data-moving], [style*=flex-shrink]')).toHaveCount(0);
    });
  }

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`the pill is painted on its segment while neighbours move, ${dir}`, async ({ page }) => {
      await openStory(page, story('motion'), { dir });
      await press(page, 'Set Day')();
      await settle(page);
      for (const name of ['Full', 'Hug']) {
        for (let step = 0; step < 2; step++) {
          const gap = await paintedGap(group(page, name), press(page, 'Toggle first segment'));
          expect(gap.frames, name).toBeGreaterThan(5);
          expect(gap.worst, name).toBeLessThanOrEqual(1);
        }
      }
    });
  }

  test('a segment added and selected at once takes the pill as it grows', async ({
    page,
  }) => {
    await openStory(page, story('motion'));
    await press(page, 'Set Day')();
    await settle(page);
    const control = group(page, 'Full');
    const targets = { pill: both.full, custom: '[aria-label=Full] > [data-segment=Custom]' };
    for (const next of ['Custom', 'Day']) {
      const recording = await recordMotion(page, {
        targets,
        action: press(page, 'Toggle custom range'),
      });
      // The pill chases a segment that is itself moving: it may pass and return.
      await expectSmooth(evenly(recording), reversed);
      await expectPillOn(control, next);
    }
  });

  test('the selected segment leaves with its pill', async ({ page }) => {
    await openStory(page, story('motion'));
    const control = group(page, 'Hug');
    await press(page, 'Toggle first segment')();
    await segment(control, 'Hour').click();
    await settle(page);
    const recording = await recordMotion(page, {
      targets: {
        pill: '[aria-label=Hug] > span[aria-hidden]',
        hour: '[aria-label=Hug] > [data-segment=Hour]',
        track: '[aria-label=Hug]',
      },
      action: press(page, 'Toggle first segment'),
    });
    await expectSmooth(evenly(recording));
    await expect(page.locator('[aria-label=Hug] > span')).toHaveCSS('opacity', '0');
  });

  test('turns round when a segment comes back before it has left', async ({ page }) => {
    await openStory(page, story('motion'));
    await press(page, 'Set Day')();
    await settle(page);
    for (const pause of [150, 300]) {
      const recording = await recordMotion(page, {
        targets: {
          extra: '[aria-label=Hug] > [data-segment=Hour]',
          track: '[aria-label=Hug]',
        },
        action: async () => {
          await press(page, 'Toggle first segment')();
          await page.waitForTimeout(pause);
          await press(page, 'Toggle first segment')();
          await page.waitForTimeout(pause);
          await press(page, 'Toggle first segment')();
        },
      });
      await expectSmooth(evenly(recording), reversed);
      await expect(page.locator('[aria-label=Hug] > [data-segment=Hour]')).toHaveCount(1);
      await expect(page.locator('[data-leaving]')).toHaveCount(0);
      await press(page, 'Toggle first segment')();
      await expect(page.locator('[data-segment=Hour]')).toHaveCount(0);
      await settle(page);
    }
  });

  test('a new label eases the segment to its width', async ({ page }) => {
    await openStory(page, story('motion'));
    const targets = {
      segment: '[aria-label=Hug] > [data-segment=Week]',
      next: '[aria-label=Hug] > [data-segment=Month]',
      track: '[aria-label=Hug]',
    };
    for (let step = 0; step < 2; step++) {
      const recording = await recordMotion(page, {
        targets,
        action: press(page, 'Toggle long label'),
      });
      await expectSmooth(evenly(recording));
      const widths = recording.frames.map((frame) => Math.round(frame.targets.segment!.width));
      expect(new Set(widths).size).toBeGreaterThan(8);
    }
    await expect(page.locator('[data-moving], [style*=flex-shrink]')).toHaveCount(0);
    await expectPillOn(group(page, 'Hug'), 'Week');
  });

  test('a track arrives and leaves with its segments', async ({ page }) => {
    await openStory(page, story('motion'));
    const targets = {
      track: '[aria-label=Loaded]',
      week: '[aria-label=Loaded] > [data-segment=Week]',
    };
    for (let round = 0; round < 2; round++) {
      await expectSmooth(
        evenly(await recordMotion(page, { targets, action: press(page, 'Toggle loaded') })),
      );
    }
    await expect(group(page, 'Loaded')).toHaveCount(0);
    await expect(page.locator('[aria-label=Loaded]')).toBeHidden();
  });

  test('a control shown after being hidden does not grow its pill', async ({ page }) => {
    await openStory(page, story('motion'));
    await press(page, 'Set Day')();
    await press(page, 'Toggle display')();
    // A new width while hidden, so the old measurement is wrong.
    await press(page, 'Toggle width')();
    await settle(page);
    const recording = await recordMotion(page, {
      targets: both,
      action: press(page, 'Toggle display'),
    });
    for (const which of ['full', 'hug'] as const) {
      const widths = recording.frames.flatMap(({ targets: t }) =>
        t[which] ? [Math.round(t[which].width)] : [],
      );
      expect(new Set(widths).size, which).toBe(1);
      expectPillStaysOnLabel(recording, which);
    }
    await expectPillOn(group(page, 'Full'), 'Day');
  });

  test('a direction changed at run time takes the pill along', async ({ page }) => {
    await openStory(page, story('playground'));
    await page.evaluate(() => {
      const preview = window as unknown as {
        __STORYBOOK_ADDONS_CHANNEL__: { emit: (event: string, data: unknown) => void };
      };
      preview.__STORYBOOK_ADDONS_CHANNEL__.emit('updateGlobals', {
        globals: { direction: 'rtl' },
      });
    });
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expectPillOn(group(page, 'Period'), 'Week');
  });

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);

    test('segments only fade as they join and leave', async ({ page }) => {
      await openStory(page, story('motion'));
      const targets = {
        extra: '[aria-label=Hug] > [data-segment=Hour]',
        neighbour: '[aria-label=Hug] > [data-segment=Month]',
        track: '[aria-label=Hug]',
      };
      for (let step = 0; step < 2; step++) {
        const recording = await recordMotion(page, {
          targets,
          action: press(page, 'Toggle first segment'),
        });
        await expectSmooth(recording, { reducedMotion: true });
        const faded = recording.frames.flatMap(({ targets: t }) =>
          t.extra ? [Math.round(t.extra.opacity * 10)] : [],
        );
        expect(new Set(faded).size).toBeGreaterThan(4);
      }
    });

    test('the two fills cross-fade and nothing moves', async ({ page }) => {
      await openStory(page, story('playground'));
      await slowTokens(page);
      const control = group(page, 'Period');
      const week = segment(control, 'Week');
      const year = segment(control, 'Year');
      await expect(pillOf(control)).toBeHidden();

      const boxes = () => Promise.all(periods.map((name) => segment(control, name).boundingBox()));
      const before = await boxes();
      gradual(await framesOf(year, 'background-color', () => year.click()), 'the new fill');
      await settle(page);
      gradual(await framesOf(year, 'background-color', () => week.click()), 'the old fill');
      expect(await boxes()).toEqual(before);
    });

    test('clearing and setting the selection only fades', async ({ page }) => {
      await openStory(page, story('motion'));
      for (const name of ['Set Day', 'Set Year', 'Set None', 'Set Day']) {
        await expectSmooth(
          await recordMotion(page, {
            targets: { track: '[aria-label=Full]', day: '[aria-label=Full] > button' },
            action: press(page, name),
          }),
          { reducedMotion: true },
        );
      }
    });
  });
});

test.describe('keyboard and focus', () => {
  test('is one tab stop, moved by arrows, Home and End', async ({ page }) => {
    await openStory(page, story('playground'));
    const control = group(page, 'Period');
    await tabTo(page, segment(control, 'Week'));
    for (const [key, name] of [
      ['End', 'Year'],
      ['ArrowRight', 'Day'],
      ['ArrowLeft', 'Year'],
      ['Home', 'Day'],
      ['ArrowDown', 'Week'],
      ['ArrowUp', 'Day'],
    ] as const) {
      await page.keyboard.press(key);
      await expect(segment(control, name), key).toBeFocused();
      await expect(segment(control, name), key).toBeChecked();
    }
    // The next Tab leaves the group altogether.
    await pressTab(page);
    await expect(control.locator(':focus')).toHaveCount(0);
  });

  test('reverses the arrows right to left', async ({ page }) => {
    await openStory(page, story('playground'), { dir: 'rtl' });
    const control = group(page, 'Period');
    const x = async (name: string) => (await segment(control, name).boundingBox())!.x;
    expect(await x('Day')).toBeGreaterThan(await x('Year'));
    await tabTo(page, segment(control, 'Week'));
    await page.keyboard.press('ArrowRight');
    await expect(segment(control, 'Day')).toBeChecked();
    await expectPillOn(control, 'Day');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(segment(control, 'Month')).toBeChecked();
    await expectPillOn(control, 'Month');
  });

  for (const theme of themes) {
    test(`shows focus on selected and other segments, ${theme}`, async ({ page }) => {
      for (const size of ['sm', 'md', 'lg']) {
        await openStory(page, story('playground'), { theme, args: { size } });
        const week = segment(page, 'Week');
        await tabTo(page, week);
        await settle(page);
        await expectFocusVisible(week);
      }
      // A segment that is not selected: here the selected one is disabled.
      await openStory(page, story('disabled'), { theme });
      const day = segment(group(page, 'Disabled selection'), 'Day');
      await tabTo(page, day);
      await settle(page);
      await expectFocusVisible(day);
    });
  }

  test('a disabled selection leaves the group reachable', async ({ page }) => {
    await openStory(page, story('disabled'));
    const control = group(page, 'Disabled selection');
    await tabTo(page, segment(control, 'Day'));
    await page.keyboard.press('End');
    await expect(segment(control, 'Year')).toBeChecked();
  });

  test('hands focus on when the focused segment is removed', async ({ page }) => {
    await openStory(page, story('motion'));
    // Clicked from the page, so focus stays where it is.
    const toggle = () =>
      page
        .getByRole('button', { name: 'Toggle first segment' })
        .evaluate((button: HTMLElement) => button.click());
    const control = group(page, 'Hug');
    for (const select of [false, true]) {
      await toggle();
      const hour = segment(control, 'Hour');
      if (select) await hour.click();
      await hour.focus();
      await toggle();
      await expect(hour).toHaveCount(0);
      await expect(control.locator('[role=radio]:focus')).toHaveCount(1);
    }
  });
});

test.describe('forms', () => {
  test('submits, resets and requires a choice', async ({ page }) => {
    await openStory(page, story('in-a-form'));
    const output = page.locator('output');
    const send = page.getByRole('button', { name: 'Send' });

    // The browser blocks the form and takes the user to the required group.
    await send.click();
    await expect(output).toHaveText('');
    await expect(segment(page, 'Free')).toBeFocused();

    // The browser's bubble must leave the choices free to be clicked.
    await segment(page, 'Day').click();
    await segment(page, 'Pro').click();
    await expect(segment(page, 'Pro')).toBeChecked();
    // From the keyboard: the bubble opens under the control, over the buttons.
    await send.press('Enter');
    await expect(output).toHaveText('period=day&plan=pro');

    await page.getByRole('button', { name: 'Reset' }).press('Enter');
    await expect(segment(page, 'Week')).toBeChecked();
    await expect(segment(page, 'Pro')).not.toBeChecked();
    await expectPillOn(group(page, 'Period'), 'Week');
    await expect(pillOf(group(page, 'Plan'))).toHaveCSS('opacity', '0');
    // What would be submitted is what is shown.
    expect(
      await page
        .locator('form')
        .evaluate((form: HTMLFormElement) => [...new FormData(form)].join(';')),
    ).toBe('period,week');
  });
});

test.describe('forced colours', () => {
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');
  test.use(emulate.forcedColors);

  const look = (element: Locator) =>
    element.evaluate((node) => {
      const style = getComputedStyle(node);
      return {
        fill: style.backgroundColor,
        text: style.color,
        outline: `${style.outlineStyle} ${style.outlineWidth}`,
        shadow: style.boxShadow,
      };
    });

  for (const theme of themes) {
    test(`shows the track, the selection, focus and disabled, ${theme}`, async ({ page }) => {
      await openStory(page, story('disabled'), { theme, forcedColors: true });
      const control = group(page, 'Disabled segment');
      const track = await control.evaluate((node) => getComputedStyle(node).outlineWidth);
      expect(track).toBe('1px');
      await expect(pillOf(control)).toBeHidden();

      const [day, week, month] = await Promise.all(
        ['Day', 'Week', 'Month'].map((name) => look(segment(control, name))),
      );
      expect(week!.fill).not.toBe(day!.fill);
      expect(week!.text).not.toBe(day!.text);
      // Disabled reads differently.
      expect(month!.text).not.toBe(day!.text);
      // No ring around segments at rest.
      expect(day!.outline).toBe('none 0px');

      await tabTo(page, segment(control, 'Week'));
      await settle(page);
      const focused = await look(segment(control, 'Week'));
      expect(focused.outline).toBe('solid 2px');
      // Only transparent layers: the ring is the outline alone.
      expect(focused.shadow).not.toContain('rgb(');
      await expectFocusVisible(segment(control, 'Week'));

      await page.keyboard.press('ArrowRight');
      await settle(page);
      await expectFocusVisible(segment(control, 'Year'));
    });
  }

  test('keeps the system colours under reduced motion too', async ({ page }) => {
    await openStory(page, story('playground'), { forcedColors: true, reducedMotion: false });
    const week = segment(page, 'Week');
    const fill = (await look(week)).fill;
    await openStory(page, story('playground'), { forcedColors: true, reducedMotion: true });
    expect((await look(week)).fill).toBe(fill);
  });
});

test.describe('layout', () => {
  test('one row keeps the designed sizes', async ({ page }) => {
    await openStory(page, story('examples'));
    for (const [name, width, height] of [
      ['Period sm', 270, 32],
      ['Period md', 280, 40],
      ['Period lg', 290, 48],
      ['Layout', 172, 40],
      ['Theme', 156, 40],
      ['Billing', 280, 40],
    ] as const) {
      const box = (await group(page, name).boundingBox())!;
      expect(box.height, name).toBe(height);
      // Text is measured a little differently by each engine.
      expect(Math.abs(box.width - width), `${name} is ${box.width} wide`).toBeLessThan(4);
    }
  });

  for (const [zoom, options] of [
    ['320px', emulate.reflow],
    ['200% zoom', emulate.zoom200],
  ] as const) {
    test.describe(zoom, () => {
      test.use(options);

      for (const dir of ['ltr', 'rtl'] as const) {
        test(`wraps and keeps everything inside, ${dir}`, async ({ page }) => {
          await openStory(page, story('long-content'), { dir });
          await expectNoHorizontalScroll(page);
          const spills = await page.getByRole('radiogroup').evaluateAll((all) =>
            all.flatMap((track) => {
              const outer = track.getBoundingClientRect();
              return [...track.querySelectorAll('[role=radio]')].flatMap((item) => {
                const box = item.getBoundingClientRect();
                const out = box.left < outer.left - 0.5 || box.right > outer.right + 0.5;
                return out || item.scrollWidth > item.clientWidth ? [item.textContent] : [];
              });
            }),
          );
          expect(spills).toEqual([]);
          const control = group(page, 'Long labels');
          await segment(control, 'Pay only for what you use').click();
          await expectPillOn(control, 'Pay only for what you use');
        });
      }

      test('the examples fit', async ({ page }) => {
        await openStory(page, story('examples'));
        // The story itself is a fixed row; only the controls are on trial.
        for (const control of await page.getByRole('radiogroup').all()) {
          expect(await control.evaluate((n) => n.scrollWidth - n.clientWidth)).toBeLessThanOrEqual(
            0,
          );
        }
      });
    });
  }
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('selects with taps and is big enough to hit', async ({ page }) => {
    await openStory(page, story('playground'), { args: { size: 'sm' } });
    await expectTargetSize(page.getByRole('radio'));
    await segment(page, 'Year').tap();
    await expectPillOn(group(page, 'Period'), 'Year');
  });
});

test.describe('accessibility', () => {
  for (const theme of themes) {
    test(`passes axe hovered and focused, ${theme}`, async ({ page }) => {
      await openStory(page, story('disabled'), { theme });
      await tabTo(page, segment(group(page, 'Disabled segment'), 'Week'));
      await segment(group(page, 'Disabled segment'), 'Day').hover();
      await expectNoAxeViolations(page);
    });
  }
});
