// Spinner in real browsers. It takes no focus, keys, pointer or touch and has no
// value, so there is no keyboard, focus, target size or gesture to check. Not
// covered here: what a screen reader says, which needs a person with NVDA and
// VoiceOver.
import type { Locator, Page } from '@playwright/test';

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

const playground = 'feedback-spinner--playground';
const toggling = 'feedback-spinner--toggling';
const status = '#storybook-root [role=status]';
const turning = (page: Page) => page.locator('#storybook-root svg').first();

/**
 * How far the spinner turns on each 60Hz frame, in degrees, clockwise. The
 * animation is set to each moment in turn, so no frame is skipped on a busy
 * machine; it is left running.
 */
function turnPerFrame(svg: Locator, frames: number) {
  return svg.evaluate((element, count) => {
    const [animation] = element.getAnimations();
    animation!.pause();
    const angles: number[] = [];
    for (let frame = 0; frame <= count; frame++) {
      animation!.currentTime = (frame * 1000) / 60;
      const matrix = new DOMMatrix(getComputedStyle(element).transform);
      angles.push((Math.atan2(matrix.b, matrix.a) * 180) / Math.PI);
    }
    animation!.play();
    return angles.slice(1).map((angle, index) => ((angle - angles[index]! + 540) % 360) - 180);
  }, frames);
}

const timing = (svg: Locator) =>
  svg.evaluate((element) =>
    element.getAnimations().map((animation) => {
      const { duration, iterations } = animation.effect!.getTiming();
      return { duration, iterations, state: animation.playState };
    }),
  );

for (const size of ['sm', 'md', 'lg', 'xl']) {
  test(`speeds up and slows down smoothly, without a seam, size ${size}`, async ({ page }) => {
    await openStory(page, playground, { args: { size } });
    expect(await timing(turning(page))).toEqual([
      { duration: 2000, iterations: Infinity, state: 'running' },
    ]);

    // Two and a half cycles: 120 frames each.
    const steps = await turnPerFrame(turning(page), 300);
    // Always forward: 0.45 turns a second at the slowest, 1.55 at the fastest.
    expect(Math.min(...steps)).toBeCloseTo(2.7, 1);
    expect(Math.max(...steps)).toBeCloseTo(9.3, 1);
    // The speed never changes by much from one frame to the next, the frames
    // where one cycle meets the next included.
    for (const [index, step] of steps.slice(1).entries()) {
      expect(Math.abs(step - steps[index]!), `frame ${index + 1}`).toBeLessThan(0.3);
    }
    // Two turns a cycle, so it still averages a turn a second.
    expect(steps.slice(0, 120).reduce((sum, step) => sum + step)).toBeCloseTo(720, 0);
    // One speed up and one slow down a cycle: no other change of direction.
    const speeding = steps.slice(1, 120).map((step, index) => step > steps[index]!);
    expect(speeding.filter((value, index) => index > 0 && value !== speeding[index - 1])).toEqual([
      false,
    ]);
  });
}

test('turns about its own centre', async ({ page }) => {
  await openStory(page, playground, { args: { size: 'xl' } });
  const offsets = await turning(page).evaluate((element) => {
    const [animation] = element.getAnimations();
    animation!.pause();
    const outer = element.parentElement!.getBoundingClientRect();
    return Array.from({ length: 24 }, (_, index) => {
      animation!.currentTime = (index * 2000) / 24;
      const inner = element.getBoundingClientRect();
      return Math.hypot(
        inner.x + inner.width / 2 - (outer.x + outer.width / 2),
        inner.y + inner.height / 2 - (outer.y + outer.height / 2),
      );
    });
  });
  expect(Math.max(...offsets)).toBeLessThan(0.05);
});

test('turns steadily under reduced motion', async ({ page }) => {
  await openStory(page, playground, { reducedMotion: true });
  expect(await timing(turning(page))).toEqual([
    { duration: 1000, iterations: Infinity, state: 'running' },
  ]);
  for (const step of await turnPerFrame(turning(page), 150)) expect(step).toBeCloseTo(6, 1);

  // The setting changing under it swaps the turn.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect.poll(async () => (await timing(turning(page)))[0]!.duration).toBe(2000);
});

test('turns clockwise in right-to-left too', async ({ page }) => {
  await openStory(page, playground, { dir: 'rtl' });
  for (const step of await turnPerFrame(turning(page), 120)) expect(step).toBeGreaterThan(0);
});

for (const reducedMotion of [false, true]) {
  test(`fades in and out${reducedMotion ? ' under reduced motion' : ''}`, async ({ page }) => {
    await openStory(page, toggling, { reducedMotion });
    const toggle = page.getByRole('button', { name: 'Toggle' });
    const spinner = page.locator(status);

    for (const state of ['visible', 'detached'] as const) {
      const recording = await recordMotion(page, {
        targets: { spinner: status },
        action: async () => {
          await toggle.click();
          await spinner.waitFor({ state });
        },
      });
      await expectSmooth(recording, { reducedMotion });
      const opacities = recording.frames.flatMap((frame) => frame.targets.spinner?.opacity ?? []);
      expect(new Set(opacities).size, 'opacities on the way').toBeGreaterThan(8);
    }
  });
}

test('makes and gives up its room in a row smoothly', async ({ page }) => {
  await openStory(page, 'feedback-spinner--in-a-row');
  const toggle = page.getByRole('button', { name: 'Save' });
  const after = page.getByTestId('after');
  const start = (await after.boundingBox())!.x;

  for (const [state, room] of [
    ['visible', 26],
    ['detached', 0],
  ] as const) {
    const recording = await recordMotion(page, {
      targets: { spinner: status, after: '[data-testid=after]' },
      action: async () => {
        await toggle.click();
        await page.locator(status).waitFor({ state });
      },
    });
    await expectSmooth(recording);
    expect((await after.boundingBox())!.x - start).toBeCloseTo(room, 0);
  }
});

test('comes back halfway through leaving without starting over', async ({ page }) => {
  await openStory(page, toggling);
  const toggle = page.getByRole('button', { name: 'Toggle' });
  const spinner = page.locator(status);
  await toggle.click();
  await expect(spinner).toHaveCSS('opacity', '1');
  await spinner.evaluate((element) => {
    const [animation] = element.querySelector('svg')!.getAnimations();
    Object.assign(window, { __turn: { element, animation } });
  });

  const recording = await recordMotion(page, {
    targets: { spinner: status },
    // Both presses from inside the page, the second on the first frame where the
    // spinner is half gone: from out here it would be too late on a busy machine.
    action: () =>
      toggle.evaluate(
        (button: HTMLElement, selector) =>
          new Promise<void>((resolve) => {
            const element = document.querySelector(selector)!;
            button.click();
            const wait = () => {
              if (Number(getComputedStyle(element).opacity) > 0.7) {
                requestAnimationFrame(wait);
                return;
              }
              button.click();
              resolve();
            };
            requestAnimationFrame(wait);
          }),
        status,
      ),
  });
  // Turning back is meant to go against the first direction.
  await expectSmooth(recording, { ignore: ['jitter', 'backward', 'overshoot'] });
  const opacities = recording.frames.map((frame) => frame.targets.spinner!.opacity);
  for (const [index, opacity] of opacities.slice(1).entries()) {
    expect(Math.abs(opacity - opacities[index]!), `frame ${index + 1}`).toBeLessThan(0.25);
  }
  expect(opacities.at(-1)).toBe(1);
  // The same element, turning the same turn.
  expect(
    await page.evaluate(() => {
      const { element, animation } = (
        window as unknown as { __turn: { element: Element; animation: Animation } }
      ).__turn;
      return element.isConnected && element.querySelector('svg')!.getAnimations()[0] === animation;
    }),
  ).toBe(true);
});

/** The colour and width halfway through a change, and what is being eased. */
function halfway(page: Page) {
  return page.locator(status).evaluate(async (spinner) => {
    const read = () => {
      const { color, width } = getComputedStyle(spinner);
      return { color, width: parseFloat(width) };
    };
    const before = read();
    spinner.parentElement!.querySelector('button')!.click();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const transitions = spinner.getAnimations() as CSSTransition[];
    for (const transition of transitions) {
      transition.pause();
      transition.currentTime = Number(transition.effect!.getTiming().duration) / 2;
    }
    const middle = read();
    for (const transition of transitions) transition.finish();
    const properties = transitions.map((transition) => transition.transitionProperty).sort();
    return { before, middle, after: read(), properties };
  });
}

for (const reducedMotion of [false, true]) {
  const under = reducedMotion ? ' under reduced motion' : '';
  test(`eases to another tone and size${under}`, async ({ page }) => {
    await openStory(page, 'feedback-spinner--changing', { reducedMotion });
    await expect(page.locator(status)).toHaveCSS('opacity', '1');

    for (const [from, to] of [
      [16, 48],
      [48, 16],
    ] as const) {
      const { before, middle, after, properties } = await halfway(page);
      expect(properties).toEqual(reducedMotion ? ['color'] : ['color', 'height', 'width']);
      expect([before.width, after.width]).toEqual([from, to]);
      expect(middle.color).not.toBe(before.color);
      expect(middle.color).not.toBe(after.color);
      if (reducedMotion) {
        expect(middle.width).toBe(to);
      } else {
        expect(middle.width).toBeGreaterThan(16);
        expect(middle.width).toBeLessThan(48);
      }
    }
  });
}

test('grows and shrinks frame by frame', async ({ page }) => {
  await openStory(page, 'feedback-spinner--changing');
  const spinner = page.locator(status);
  await expect(spinner).toHaveCSS('opacity', '1');

  for (const width of ['48px', '16px']) {
    const recording = await recordMotion(page, {
      targets: { spinner: status },
      action: async () => {
        await page.getByRole('button', { name: 'Change' }).click();
        await expect(spinner).toHaveCSS('width', width);
      },
    });
    await expectSmooth(recording);
  }
});

test('appears empty and then says that it is loading, once', async ({ page }) => {
  await openStory(page, toggling);
  await page.evaluate(() => {
    const heard: string[] = [];
    Object.assign(window, { __heard: heard });
    new MutationObserver(() => {
      const text = document.querySelector('#storybook-root [role=status]')?.textContent;
      if (text !== undefined && text !== heard.at(-1)) heard.push(text);
    }).observe(document.querySelector('#storybook-root')!, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  });
  await page.getByRole('button', { name: 'Toggle' }).click();
  await expect(page.locator(status)).toHaveText('Loading');
  expect(await page.evaluate(() => (window as unknown as { __heard: string[] }).__heard)).toEqual([
    '',
    'Loading',
  ]);
});

test('does not lengthen the page from inside a scrolling box', async ({ page }) => {
  await openStory(page, playground);
  const grown = await page.locator(status).evaluate((spinner) => {
    const box = spinner.parentElement!.appendChild(document.createElement('div'));
    box.style.cssText = 'height: 100px; overflow: auto';
    box.appendChild(document.createElement('div')).style.height = '3000px';
    box.append(spinner);
    return document.documentElement.scrollHeight - document.documentElement.clientHeight;
  });
  expect(grown).toBeLessThanOrEqual(0);
});

/** Contrast of the arc with what is behind it and with the faint ring under it. */
function contrast(spinners: Locator) {
  return spinners.evaluateAll((elements) => {
    const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    const paint = (colors: [string, number][]) => {
      canvas.clearRect(0, 0, 1, 1);
      for (const [color, alpha] of colors) {
        canvas.globalAlpha = alpha;
        canvas.fillStyle = color;
        canvas.fillRect(0, 0, 1, 1);
      }
      const [red, green, blue] = [...canvas.getImageData(0, 0, 1, 1).data].map((value) => {
        const share = value / 255;
        return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
    };
    const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

    return elements.map((element) => {
      let behind: Element | null = element;
      while (behind && getComputedStyle(behind).backgroundColor === 'rgba(0, 0, 0, 0)') {
        behind = behind.parentElement;
      }
      const back = getComputedStyle(behind ?? document.body).backgroundColor;
      const color = getComputedStyle(element).color;
      const faint = Number(element.querySelector('circle')!.getAttribute('opacity'));
      const arc = paint([
        [back, 1],
        [color, 1],
      ]);
      return Math.min(
        ratio(arc, paint([[back, 1]])),
        ratio(
          arc,
          paint([
            [back, 1],
            [color, faint],
          ]),
        ),
      );
    });
  });
}

for (const theme of ['light', 'dark'] as const) {
  test(`draws an arc that stands out, ${theme}`, async ({ page }) => {
    for (const [id, count] of [
      ['variants', 8],
      ['examples', 4],
    ] as const) {
      await openStory(page, `feedback-spinner--${id}`, { theme });
      const spinners = page.locator('#storybook-root span:has(> svg)');
      // The theme arrives after the story, and the colour eases over to it.
      await settle(page);
      const ratios = await contrast(spinners);
      expect(ratios).toHaveLength(count);
      for (const [index, ratio] of ratios.entries()) {
        expect(ratio, `${id}, spinner ${index}`).toBeGreaterThanOrEqual(3);
      }
    }
  });
}

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  for (const theme of ['light', 'dark'] as const) {
    test(`keeps the arc in the colour of the text, ${theme}`, async ({ page }) => {
      await openStory(page, 'feedback-spinner--variants', { theme });
      await settle(page);
      const system = await page.evaluate(() => {
        const probe = document.body.appendChild(document.createElement('div'));
        probe.style.cssText = 'color: CanvasText';
        const { color } = getComputedStyle(probe);
        probe.remove();
        return color;
      });
      const circles = await page
        .locator('#storybook-root circle')
        .evaluateAll((elements) =>
          elements.map((element) => [
            getComputedStyle(element).stroke,
            element.getAttribute('opacity'),
          ]),
        );
      expect(circles).toHaveLength(16);
      for (const [index, [stroke, opacity]] of circles.entries()) {
        expect(stroke).toBe(system);
        // Ring and arc alternate: the ring stays faint, so the arc shows.
        expect(opacity).toBe(index % 2 ? null : '0.22');
      }
    });
  }
});

for (const [name, settings] of [
  ['320px', emulate.reflow],
  ['200% zoom', emulate.zoom200],
] as const) {
  test.describe(name, () => {
    test.use(settings);
    for (const dir of ['ltr', 'rtl'] as const) {
      test(`keeps its size beside long text, ${dir}`, async ({ page }) => {
        await openStory(page, 'feedback-spinner--long-content', { dir });
        await expectNoHorizontalScroll(page);
        for (const svg of await page.locator('#storybook-root svg').all()) {
          const size = await svg.evaluate((element) => {
            const { width, height } = element.parentElement!.getBoundingClientRect();
            return [width, height];
          });
          expect(size).toEqual([16, 16]);
        }
      });
    }
  });
}

test('has no axe violations in either theme', async ({ page }) => {
  await checkStoriesA11y(page, 'Feedback/Spinner');
});
