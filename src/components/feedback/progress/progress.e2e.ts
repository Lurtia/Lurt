// Progress in real browsers. Nothing in it can be focused, pressed or swiped, so
// there is no keyboard, focus, target size or touch gesture to check. Not covered
// here: what a screen reader says as the value changes, which needs a person with
// NVDA and VoiceOver.
import type { Page } from '@playwright/test';

import {
  checkStoriesA11y,
  emulate,
  expect,
  expectNoHorizontalScroll,
  expectSmooth,
  openStory,
  recordMotion,
  settle,
  test,
} from '../../../test/browser';

const changing = 'feedback-progress--changing';
const fill = '#storybook-root [aria-label="Upload"] .motion-progress';
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** One frame: how much of each part is filled, from 0 to 1, and how it looks. */
interface Sample {
  bar: { share: number; opacity: number; color: string };
  rings: { share: number; figure: number; text: string; opacity: number; color: string }[];
}

/**
 * Reads what `recordMotion` cannot measure, the arc and the figure in it, after
 * every frame the browser draws, while `action` runs under the recorder.
 */
async function record(
  page: Page,
  action: () => Promise<unknown>,
  { slowDown = 4 }: { slowDown?: number } = {},
) {
  await page.evaluate(() => {
    const state = { samples: [] as Sample[], done: false };
    Object.assign(window, { __progress: state });
    const find = (name: string) =>
      document.querySelector(`#storybook-root [aria-label="${name}"]`)!;
    const read = () => {
      const bar = find('Upload').querySelector('.motion-progress')!;
      state.samples.push({
        bar: {
          share:
            bar.getBoundingClientRect().width / bar.parentElement!.getBoundingClientRect().width,
          opacity: Number(getComputedStyle(bar).opacity),
          color: getComputedStyle(bar).backgroundColor,
        },
        rings: ['Upload ring', 'Upload large ring'].map((name) => {
          const root = find(name);
          const arc = root.querySelector('[data-arc]')!;
          const style = getComputedStyle(arc);
          const length = Number(arc.getAttribute('stroke-dasharray'));
          return {
            share: 1 - parseFloat(style.strokeDashoffset) / length,
            figure: parseInt(root.querySelector('.tabular-nums')!.textContent, 10) / 100,
            text: root.querySelector('.tabular-nums')!.textContent,
            opacity: Number(style.opacity),
            color: style.stroke,
          };
        }),
      });
      // After every other frame callback, so what is read is what gets painted.
      if (!state.done) requestAnimationFrame(() => setTimeout(read));
    };
    read();
  });
  const recording = await recordMotion(page, { targets: { fill }, action, slowDown });
  const samples = await page.evaluate(() => {
    const { __progress } = window as unknown as {
      __progress: { samples: Sample[]; done: boolean };
    };
    __progress.done = true;
    return __progress.samples;
  });
  return { recording, samples };
}

/** The figure is the arc's, and the bar is where the arcs are, on every frame. */
function expectTogether(samples: Sample[]) {
  for (const [frame, { bar, rings }] of samples.entries()) {
    for (const ring of rings) {
      expect(ring.text, `figure, frame ${frame}`).toMatch(/^\d+%$/);
      // The figure is a whole percentage.
      expect(Math.abs(ring.figure - ring.share), `figure, frame ${frame}`).toBeLessThan(0.011);
      expect(Math.abs(bar.share - ring.share), `bar, frame ${frame}`).toBeLessThan(0.02);
    }
  }
}

/** The largest change between two frames of any part. */
function largestStep(samples: Sample[]) {
  const shares = (sample: Sample) => [sample.bar.share, ...sample.rings.map((ring) => ring.share)];
  return Math.max(
    ...samples.slice(1).map((sample, index) => {
      const before = shares(samples[index]!);
      return Math.max(...shares(sample).map((share, part) => Math.abs(share - before[part]!)));
    }),
  );
}

async function expectAt(page: Page, percent: number) {
  await settle(page);
  for (const name of ['Upload', 'Upload ring', 'Upload large ring']) {
    const root = page.getByRole('progressbar', { name, exact: true });
    await expect(root).toHaveAttribute('aria-valuenow', String(percent));
    if (name !== 'Upload') await expect(root).toContainText(`${percent}%`);
  }
}

for (const slowDown of [1, 4]) {
  test(`moves the bar, arc and figure together, slowed ${slowDown} times`, async ({ page }) => {
    await openStory(page, changing);
    let from = 0.25;
    // Forward, to the full ring, to empty and up from empty.
    for (const to of [75, 100, 0, 50]) {
      const { recording, samples } = await record(page, () => button(page, `${to}`).click(), {
        slowDown,
      });
      await expectSmooth(recording);
      expectTogether(samples);
      const direction = Math.sign(to / 100 - from);
      for (const [index, sample] of samples.slice(1).entries()) {
        for (const [part, ring] of sample.rings.entries()) {
          const step = direction * (ring.share - samples[index]!.rings[part]!.share);
          expect(step, `ring went back to ${to}, frame ${index + 1}`).toBeGreaterThan(-0.002);
        }
      }
      if (slowDown === 4) {
        // Many steps in between, none of them large.
        expect(new Set(samples.map((sample) => sample.rings[0]!.share)).size).toBeGreaterThan(15);
        expect(largestStep(samples)).toBeLessThan(0.12);
      }
      await expectAt(page, to);
      const last = samples.at(-1)!;
      expect(last.bar.share).toBeCloseTo(to / 100, 2);
      expect(last.rings[0]!.share).toBeCloseTo(to / 100, 2);
      expect(last.rings[0]!.opacity).toBe(to === 0 ? 0 : 1);
      from = to / 100;
    }
  });
}

test('turns around halfway without a jump', async ({ page }) => {
  await openStory(page, changing);
  const { recording, samples } = await record(page, async () => {
    for (const to of [100, 0, 75]) {
      await button(page, `${to}`).click();
      await page.waitForTimeout(250);
    }
  });
  // Turning back is meant to move against the first direction.
  await expectSmooth(recording, { ignore: ['jitter', 'backward', 'overshoot'] });
  expectTogether(samples);
  expect(largestStep(samples)).toBeLessThan(0.12);
  await expectAt(page, 75);
});

test('survives being changed faster than it can move', async ({ page }) => {
  await openStory(page, changing);
  const { samples } = await record(page, async () => {
    for (let index = 0; index < 12; index++) {
      await button(page, index % 2 ? '100' : '0').click();
      await page.waitForTimeout(30);
    }
  });
  expectTogether(samples);
  expect(largestStep(samples)).toBeLessThan(0.2);
  await expectAt(page, 100);
});

test('cross-fades a change of tone without moving', async ({ page }) => {
  await openStory(page, changing);
  for (let tone = 0; tone < 4; tone++) {
    const { recording, samples } = await record(page, () => button(page, 'Next tone').click());
    await expectSmooth(recording);
    for (const colors of [
      samples.map((sample) => sample.bar.color),
      samples.map((sample) => sample.rings[0]!.color),
    ]) {
      expect(new Set(colors).size, 'colours on the way').toBeGreaterThan(8);
    }
    for (const sample of samples) expect(sample.bar.share).toBeCloseTo(0.25, 2);
  }
});

test('changes size at once under reduced motion, and fades to and from empty', async ({ page }) => {
  await openStory(page, changing, { reducedMotion: true });
  let from = 0.25;
  for (const to of [75, 0, 50, 100, 0]) {
    const { recording, samples } = await record(page, () => button(page, `${to}`).click());
    await expectSmooth(recording, { reducedMotion: true });
    expectTogether(samples);
    const empty = to === 0;
    const wasEmpty = from === 0;
    for (const sample of samples) {
      for (const part of [sample.bar, ...sample.rings]) {
        // Never a size in between.
        expect(Math.min(Math.abs(part.share - from), Math.abs(part.share - to / 100))).toBeLessThan(
          0.01,
        );
        // The old fill is gone from sight before it is gone from the track.
        if (empty && part.share < 0.01) expect(part.opacity).toBeLessThan(0.05);
      }
    }
    if (empty || wasEmpty) {
      for (const opacities of [
        samples.map((sample) => sample.bar.opacity),
        samples.map((sample) => sample.rings[0]!.opacity),
      ]) {
        expect(new Set(opacities).size, 'opacities on the way').toBeGreaterThan(8);
      }
    }
    await expectAt(page, to);
    from = to / 100;
  }
});

test('mirrors the bar in right-to-left, and keeps the ring clockwise', async ({ page }) => {
  await openStory(page, changing, { dir: 'rtl' });
  const indicator = page.locator(fill);
  const edges = () =>
    indicator.evaluate((element) => {
      const inner = element.getBoundingClientRect();
      const outer = element.parentElement!.getBoundingClientRect();
      return { right: outer.right - inner.right, share: inner.width / outer.width };
    });
  expect((await edges()).right).toBeCloseTo(0, 0);
  expect((await edges()).share).toBeCloseTo(0.25, 2);

  const { recording } = await record(page, () => button(page, '75').click());
  await expectSmooth(recording);
  expect((await edges()).right).toBeCloseTo(0, 0);
  expect((await edges()).share).toBeCloseTo(0.75, 2);
  const ring = page.getByRole('progressbar', { name: 'Upload ring', exact: true });
  await expect(ring).toContainText('75%');
  await expect(ring.locator('[data-arc]')).toHaveAttribute('transform', /^rotate\(-90 /);
});

test('keeps a figure with a unit in its own order in right-to-left', async ({ page }) => {
  await openStory(page, 'feedback-progress--long-content', { dir: 'rtl' });
  const figure = page
    .getByRole('progressbar', { name: 'Storage used' })
    .getByText('41 GB', { exact: true });
  const order = await figure.evaluate((element) => {
    const x = (start: number, end: number) => {
      const range = document.createRange();
      range.setStart(element.firstChild!, start);
      range.setEnd(element.firstChild!, end);
      return range.getBoundingClientRect().x;
    };
    return x(0, 2) < x(3, 5);
  });
  expect(order, 'the number comes before the unit').toBe(true);
});

const figure = '#storybook-root [role=progressbar] .tabular-nums';

/** The figure after every frame the recorder draws while `action` runs. */
async function watchFigure(page: Page, action: () => Promise<unknown>) {
  type Watched = Window & { __figure?: { seen: number[]; done: boolean } };
  await page.evaluate((selector) => {
    const state = { seen: [] as number[], done: false };
    (window as Watched).__figure = state;
    const read = () => {
      state.seen.push(parseInt(document.querySelector(selector)!.textContent, 10));
      // After every other frame callback, so what is read is what gets painted.
      if (!state.done) requestAnimationFrame(() => setTimeout(read));
    };
    read();
  }, figure);
  await recordMotion(page, { targets: { figure }, action });
  return page.evaluate(() => {
    const state = (window as Watched).__figure!;
    state.done = true;
    return state.seen;
  });
}

test('counts from the value on show when the range changes', async ({ page }) => {
  await openStory(page, 'feedback-progress--quota');
  const press = (name: string) => () => button(page, name).click();
  // The same 41 GB of a bigger plan: the arc moves, the figure does not.
  expect(new Set(await watchFigure(page, press('Change plan')))).toEqual(new Set([41]));
  expect(new Set(await watchFigure(page, press('Change plan')))).toEqual(new Set([41]));
  // 41 GB of 50 to 10 GB of 200 and back: only values in between.
  for (const last of [10, 41]) {
    const seen = await watchFigure(page, press('Switch drive'));
    expect(seen.filter((value) => value < 10 || value > 41)).toEqual([]);
    expect(new Set(seen).size, 'values on the way').toBeGreaterThan(8);
    expect(seen.at(-1)).toBe(last);
  }
  // Turned back halfway: on from the value on show.
  const back = await watchFigure(page, async () => {
    await press('Switch drive')();
    await page.waitForTimeout(250);
    await press('Switch drive')();
  });
  expect(back.filter((value) => value < 10 || value > 41)).toEqual([]);
  const steps = back.slice(1).map((value, index) => Math.abs(value - back[index]!));
  expect(Math.max(...steps)).toBeLessThan(8);
  expect(back.at(-1)).toBe(41);
});

for (const reducedMotion of [false, true]) {
  test(`eases a caption over, out and in, reduced motion ${reducedMotion}`, async ({ page }) => {
    await openStory(page, 'feedback-progress--quota', { reducedMotion });
    const root = '#storybook-root [role=progressbar]';
    const layers = `${root} [id] .motion-fade`;
    // To another text, to none, and back.
    for (const [text, moves] of [
      ['of your plan', false],
      ['', true],
      ['used', true],
    ] as const) {
      // The layer on show now, apart from the one that takes its place.
      await page.locator(layers).evaluate((element) => {
        element.setAttribute('data-old', '');
      });
      const recording = await recordMotion(page, {
        targets: {
          figure: `${root} .tabular-nums`,
          leaving: `${layers}[data-old]`,
          arriving: `${layers}:not([data-old])`,
        },
        action: () => button(page, 'Next caption').click(),
      });
      await expectSmooth(recording, { reducedMotion });
      await settle(page);
      await expect(page.locator(layers)).toHaveCount(1);
      await expect(page.locator(layers)).toHaveText(text);
      // Where the text wraps to two lines the figure moves too.
      const places = new Set(recording.frames.map((frame) => frame.targets.figure?.y)).size;
      if (moves && !reducedMotion) expect(places, 'places on the way').toBeGreaterThan(4);
    }
  });
}

test('wraps the caption where the page does not wrap', async ({ page }) => {
  await openStory(page, 'feedback-progress--long-content');
  await page.addStyleTag({ content: 'body { white-space: nowrap }' });
  for (const name of ['Download', 'Data', 'Storage used']) {
    const root = page.getByRole('progressbar', { name, exact: true });
    expect(await root.evaluate(contained), name).toBe(true);
  }
});

/** Nothing inside `outer` reaches past it sideways or below. */
function contained(outer: Element) {
  const box = outer.getBoundingClientRect();
  return [...outer.querySelectorAll('.tabular-nums, [id]')].every((child) => {
    const inner = child.getBoundingClientRect();
    return (
      inner.left >= box.left - 0.5 &&
      inner.right <= box.right + 0.5 &&
      inner.bottom <= box.bottom + 0.5
    );
  });
}

for (const [name, settings] of [
  ['320px', emulate.reflow],
  ['200% zoom', emulate.zoom200],
] as const) {
  test.describe(name, () => {
    test.use(settings);
    for (const dir of ['ltr', 'rtl'] as const) {
      test(`fits long content and the edge values, ${dir}`, async ({ page }) => {
        for (const id of ['long-content', 'edges', 'changing', 'quota', 'playground']) {
          await openStory(page, `feedback-progress--${id}`, { dir });
          await expectNoHorizontalScroll(page);
          for (const root of await page.getByRole('progressbar').all()) {
            expect(await root.evaluate(contained), `${id}: ${await root.textContent()}`).toBe(true);
          }
        }
      });
    }
  });
}

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('outlines the track and fills it in the system colours', async ({ page }) => {
    await openStory(page, changing);
    const system = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement('div'));
      probe.style.cssText = 'background-color: Highlight; color: CanvasText';
      const { backgroundColor: highlight, color: text } = getComputedStyle(probe);
      probe.remove();
      return { highlight, text };
    });
    const indicator = page.locator(fill);
    expect(await indicator.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe(
      system.highlight,
    );
    expect(
      await indicator.evaluate((element) => {
        const style = getComputedStyle(element.parentElement!);
        return [style.outlineStyle, style.outlineWidth, style.outlineColor];
      }),
    ).toEqual(['solid', '1px', system.text]);

    const circles = page
      .getByRole('progressbar', { name: 'Upload ring', exact: true })
      .locator('circle');
    const strokes = await circles.evaluateAll((elements) =>
      elements.map((element) => {
        const style = getComputedStyle(element);
        return [style.stroke, style.strokeWidth];
      }),
    );
    expect(strokes).toEqual([
      [system.text, '1px'],
      [system.highlight, '6px'],
    ]);
  });
});

test('has no axe violations in either theme', async ({ page }) => {
  await checkStoriesA11y(page, 'Feedback/Progress');
});
