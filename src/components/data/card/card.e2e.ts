import type { Locator, Page } from '@playwright/test';

import {
  emulate,
  expect,
  expectFocusVisible,
  expectNoHorizontalScroll,
  expectSmooth,
  expectTargetSize,
  openStory,
  recordMotion,
  settle,
  tabSequence,
  tabTo,
  test,
} from '../../../test/browser';

// A card has no popup, no presence animation and no layout animation of its own:
// what moves is the press (scale), and what fades is the surface (shadow, fill,
// border), the focus ring and disabling. It holds no state, so there is nothing
// to control, and its content changes size as the page's own content does.

const variants = ['elevated', 'soft', 'outlined', 'flat'] as const;
const themes = ['light', 'dark'] as const;

const card = (page: Page, id: string) => page.locator(`[data-testid=${id}]`);

/** Long enough that a transition cannot end before it is paused. */
const stretchTransitions = (page: Page) =>
  page.evaluate(() => {
    for (const name of ['instant', 'quick']) {
      document.documentElement.style.setProperty(`--lurt-duration-${name}`, '20s');
    }
  });

const properties = ['box-shadow', 'background-color', 'border-top-color', 'scale', 'opacity'];

/** The styles on every frame, in real time, while the action runs. */
async function watch(element: Locator, action: () => Promise<unknown>) {
  const handle = await element.evaluateHandle((node, names) => {
    const state = { frames: [] as string[][], done: false };
    const tick = () => {
      const style = getComputedStyle(node);
      state.frames.push(names.map((name) => style.getPropertyValue(name)));
      if (!state.done) requestAnimationFrame(tick);
    };
    tick();
    return state;
  }, properties);
  await action();
  return handle.evaluate((state) => {
    state.done = true;
    return state.frames;
  });
}

const readStyles = (element: Locator) =>
  element.evaluate((node, names) => {
    const style = getComputedStyle(node);
    return names.map((name) => style.getPropertyValue(name));
  }, properties);

/** Runs the action, then draws its transitions at `count + 1` evenly spaced times. */
async function scrub(element: Locator, action: () => Promise<unknown>, count = 24) {
  await action();
  return element.evaluate(
    async (node, { names, count }) => {
      // Two frames for the new style to become a transition.
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      const animations = node.getAnimations();
      for (const animation of animations) animation.pause();
      const read = () => {
        const style = getComputedStyle(node);
        return names.map((name) => style.getPropertyValue(name));
      };
      const frames: string[][] = [];
      for (let step = 0; step <= count; step++) {
        for (const animation of animations) {
          const end = Number(animation.effect!.getComputedTiming().endTime);
          animation.currentTime = Math.min((end * step) / count, end - 0.1);
        }
        frames.push(read());
      }
      for (const animation of animations) animation.finish();
      return { frames, settled: read() };
    },
    { names: properties, count },
  );
}

/** A shadow list, one layer after another: colour (premultiplied), offsets, sizes. */
const shadows = (value: string) =>
  [...value.matchAll(/rgba?\(([^)]*)\)([^,]*)/g)].flatMap(([, color, lengths]) => {
    const [r, g, b, a = 1] = color!.split(',').map(Number);
    // Lengths near zero are written as 1.2e-05px.
    return [r! * a, g! * a, b! * a, a * 100, ...lengths!.match(/-?[\d.]+(e-?\d+)?/g)!.map(Number)];
  });

function numbers(property: string, value: string) {
  if (property === 'box-shadow') return shadows(value);
  // `none` and `1` are one scale, written two ways.
  if (property === 'scale' && value === 'none') return [1];
  return (value.match(/-?\d*\.?\d+(e-?\d+)?/g) ?? []).map(Number);
}

/** A list with fewer layers stands for one padded with invisible ones. */
const pad = (list: number[], length: number) => [
  ...list,
  ...Array<number>(Math.max(length - list.length, 0)).fill(0),
];

/**
 * Every number of every property goes one way, in small steps, and the last
 * frame is the settled style. Returns the properties that changed.
 */
function expectGradual({ frames, settled }: { frames: string[][]; settled: string[] }, step = '') {
  const changed: string[] = [];
  for (const [index, property] of properties.entries()) {
    const values = frames.map((frame) => frame[index]!);
    const label = `${property} ${step}: ${values[0]} to ${settled[index]}`;
    if (values[0] === settled[index]) {
      expect(new Set(values).size, label).toBe(1);
      continue;
    }
    changed.push(property);
    const all = [...values, settled[index]!].map((value) => numbers(property, value));
    const length = Math.max(...all.map((list) => list.length));
    const series = all.map((list) => pad(list, length));
    const end = series.pop()!;
    for (let part = 0; part < length; part++) {
      const track = series.map((entry) => entry[part]!);
      const total = end[part]! - track[0]!;
      // Browsers keep colours as whole numbers, which premultiplying magnifies.
      const unit = property === 'scale' ? 0.0005 : property === 'opacity' ? 0.011 : 1.5;
      const limit = Math.max(Math.abs(total) * 0.3, unit);
      for (let at = 1; at < track.length; at++) {
        const delta = track[at]! - track[at - 1]!;
        expect(Math.abs(delta), `${label}: a jump`).toBeLessThanOrEqual(limit);
        if (Math.abs(total) > unit) {
          expect(delta * Math.sign(total), `${label}: backward`).toBeGreaterThanOrEqual(-unit);
        }
      }
      expect(Math.abs(end[part]! - track.at(-1)!), `${label}: last frame`).toBeLessThanOrEqual(
        Math.max(Math.abs(total) * 0.05, unit),
      );
    }
  }
  return changed;
}

const away = (page: Page) => page.mouse.move(700, 10);

async function middle(element: Locator) {
  const box = (await element.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test.describe('motion', () => {
  // What each variant changes, besides shrinking while pressed.
  const surface = {
    elevated: 'box-shadow',
    soft: 'box-shadow',
    outlined: 'border-top-color',
    flat: 'background-color',
  };

  for (const theme of themes) {
    for (const variant of variants) {
      test(`${variant}: hover, press and focus change gradually, ${theme}`, async ({ page }) => {
        await openStory(page, 'data-card--motion', { theme });
        // The theme itself fades in.
        await settle(page);
        await stretchTransitions(page);
        const target = card(page, variant);
        const { x, y } = await middle(target);

        const hover = await scrub(target, () => page.mouse.move(x, y));
        expect(expectGradual(hover, 'on hover')).toContain(surface[variant]);
        const press = await scrub(target, () => page.mouse.down());
        expect(expectGradual(press, 'on press')).toContain('scale');
        const release = await scrub(target, () => page.mouse.up());
        expect(expectGradual(release, 'on release')).toContain('scale');
        const leave = await scrub(target, () => away(page));
        expect(expectGradual(leave, 'on leave')).toContain(surface[variant]);
        expect(leave.settled).toEqual(hover.frames[0]);

        // Focus by keyboard, from the card before or the button above.
        const focus = await scrub(target, () => tabTo(page, target));
        expect(expectGradual(focus, 'on focus')).toContain('box-shadow');
        const blur = await scrub(target, () => target.blur());
        expect(expectGradual(blur, 'on blur')).toContain('box-shadow');
        expect(blur.settled).toEqual(leave.settled);
      });
    }
  }

  // In real time, with nothing paused: Firefox turns a paused transition around
  // from where the clock says it is, not from where a test has put it.
  test('turns around from where it is, on hover, press and focus', async ({ page }) => {
    await openStory(page, 'data-card--motion');
    for (const variant of variants) {
      const target = card(page, variant);
      const { x, y } = await middle(target);
      const resting = await readStyles(target);
      await page.mouse.move(x, y);
      await page.mouse.down();
      await settle(page);
      const pressed = await readStyles(target);
      await page.mouse.up();
      await away(page);
      await settle(page);

      await stretchTransitions(page);
      const frames = await watch(target, async () => {
        for (const action of [
          () => page.mouse.move(x, y),
          () => away(page),
          () => page.mouse.move(x, y),
          () => page.mouse.down(),
          () => page.mouse.up(),
          () => page.mouse.down(),
          () => page.mouse.up(),
          () => target.focus(),
          () => target.blur(),
          () => away(page),
        ]) {
          await action();
          await page.waitForTimeout(400);
        }
        // Pressed again and again, faster than it can follow.
        await page.mouse.move(x, y);
        for (let index = 0; index < 6; index++) {
          await page.mouse.down();
          await page.waitForTimeout(30);
          await page.mouse.up();
          await page.waitForTimeout(30);
        }
        await away(page);
      });
      expect(frames.length, variant).toBeGreaterThan(20);

      // No frame goes a quarter of the way from one state to the other.
      for (const [index, property] of properties.entries()) {
        const tracks = frames.map((frame) => numbers(property, frame[index]!));
        const from = numbers(property, resting[index]!);
        const to = numbers(property, pressed[index]!);
        const length = Math.max(from.length, to.length, ...tracks.map((list) => list.length));
        for (let part = 0; part < length; part++) {
          const full = Math.abs((pad(to, length)[part] ?? 0) - (pad(from, length)[part] ?? 0));
          // The focus ring is a third state: colours and widths of its own.
          const reach = property === 'box-shadow' ? Math.max(full, 24) : full;
          if (reach === 0) continue;
          const track = tracks.map((list) => pad(list, length)[part]!);
          const steps = track.slice(1).map((value, at) => Math.abs(value - track[at]!));
          expect(Math.max(...steps), `${variant} ${property}`).toBeLessThanOrEqual(reach * 0.25);
        }
      }
      await page.evaluate(() => {
        for (const animation of document.getAnimations()) animation.finish();
        document.documentElement.removeAttribute('style');
      });
      await settle(page);
      expect(await readStyles(target), variant).toEqual(resting);
    }
  });

  test('the press shrinks and grows back smoothly', async ({ page }) => {
    await openStory(page, 'data-card--motion');
    for (const id of [...variants, 'link']) {
      const target = card(page, id);
      // Wide enough for one percent to be many pixels.
      await target.evaluate((node) => {
        node.style.width = '900px';
        node.style.flexShrink = '0';
      });
      const targets = { card: `[data-testid=${id}]` };
      const { x, y } = await middle(target);
      await page.mouse.move(x, y);
      await settle(page);
      for (const action of [() => page.mouse.down(), () => page.mouse.up()]) {
        await expectSmooth(await recordMotion(page, { targets, action }));
      }
      await expect(target).toHaveCSS('scale', /^(none|1)$/);
      await away(page);
      await settle(page);
    }
  });

  test('disabling fades, also while pressed or focused', async ({ page }) => {
    await openStory(page, 'data-card--motion');
    await stretchTransitions(page);
    const toggle = page.getByRole('button', { name: 'Toggle disabled' });
    for (const variant of variants) {
      const target = card(page, variant);
      // Clicking the toggle also moves the pointer off the card.
      for (const step of ['off', 'on']) {
        const change = await scrub(target, () => toggle.dispatchEvent('click'));
        expect(expectGradual(change, step)).toContain('opacity');
      }
    }
  });

  test('a disabled card does not move or light up', async ({ page }) => {
    await openStory(page, 'data-card--motion');
    await page.getByRole('button', { name: 'Toggle disabled' }).click();
    await away(page);
    await settle(page);
    for (const variant of variants) {
      const target = card(page, variant);
      const resting = await readStyles(target);
      const { x, y } = await middle(target);
      await page.mouse.move(x, y);
      await page.mouse.down();
      await settle(page);
      expect(await readStyles(target), variant).toEqual(resting);
      await page.mouse.up();
    }
  });

  test('a plain card does not answer the pointer', async ({ page }) => {
    await openStory(page, 'data-card--variants');
    for (const element of await page.locator('#storybook-root .rounded-xl.p-5').all()) {
      const resting = await readStyles(element);
      // Above the title, clear of the rounded corners and the buttons.
      await element.hover({ position: { x: 60, y: 8 } });
      await page.mouse.down();
      await settle(page);
      expect(await readStyles(element)).toEqual(resting);
      await page.mouse.up();
    }
  });

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);

    test('nothing moves; the surface still fades', async ({ page }) => {
      await openStory(page, 'data-card--motion');
      for (const id of [...variants, 'link']) {
        const target = card(page, id);
        const targets = { card: `[data-testid=${id}]` };
        const { x, y } = await middle(target);
        for (const action of [
          () => page.mouse.move(x, y),
          () => page.mouse.down(),
          () => page.mouse.up(),
          () => away(page),
        ]) {
          await expectSmooth(await recordMotion(page, { targets, action }), {
            reducedMotion: true,
          });
        }
      }
      await stretchTransitions(page);
      const elevated = card(page, 'elevated');
      const { x, y } = await middle(elevated);
      const hover = await scrub(elevated, () => page.mouse.move(x, y));
      expect(expectGradual(hover)).toEqual(['box-shadow']);
      await page.mouse.down();
      await expect(elevated).toHaveCSS('scale', /^(none|1)$/);
      await page.mouse.up();
    });
  });
});

test.describe('pointer', () => {
  // A pressed card is a little smaller. Its edge must still take the click.
  for (const id of [...variants, 'link']) {
    test(`${id}: a press at the very edge counts`, async ({ page }) => {
      await openStory(page, 'data-card--motion');
      const target = card(page, id);
      await target.evaluate((node) => {
        node.style.width = '900px';
        node.style.height = '300px';
        node.style.flexShrink = '0';
        node.addEventListener('click', (event) => {
          event.preventDefault();
          node.dataset.clicks = String(Number(node.dataset.clicks ?? 0) + 1);
        });
      });
      await target.scrollIntoViewIfNeeded();
      const box = (await target.boundingBox())!;
      const points = [
        [box.x + 1, box.y + box.height / 2],
        [box.x + box.width - 1, box.y + box.height / 2],
        [box.x + box.width / 2, box.y + 1],
        [box.x + box.width / 2, box.y + box.height - 1],
      ];
      for (const [index, [x, y]] of points.entries()) {
        await page.mouse.move(x!, y!);
        await page.mouse.down();
        await settle(page);
        await page.mouse.up();
        await expect(target).toHaveAttribute('data-clicks', String(index + 1));
        // Full size again before the next one.
        await settle(page);
      }
    });
  }

  test('stays under a pointer at its edge all through a press', async ({ page }) => {
    await openStory(page, 'data-card--motion');
    for (const id of [...variants, 'link']) {
      const target = card(page, id);
      await target.evaluate((node) => {
        node.style.width = '900px';
        node.style.flexShrink = '0';
        node.addEventListener('click', (event) => event.preventDefault());
      });
      await target.scrollIntoViewIfNeeded();
      const box = (await target.boundingBox())!;
      await page.mouse.move(box.x + box.width - 1, box.y + box.height / 2);
      await settle(page);
      const hovered = await readStyles(target);
      await page.mouse.down();
      await settle(page);
      // Growing back under a still pointer: the hover must not blink.
      const frames = await watch(target, async () => {
        await page.mouse.up();
        await page.waitForTimeout(500);
      });
      await expect.poll(() => target.evaluate((node) => node.matches(':hover')), id).toBe(true);
      await settle(page);
      expect(await readStyles(target), id).toEqual(hovered);
      // The border of an outlined card stays in its hover colour.
      if (id === 'outlined') {
        expect(new Set(frames.slice(-10).map((frame) => frame[2])).size).toBe(1);
      }
      expect(await target.evaluate((node) => node.matches(':hover')), id).toBe(true);
      await away(page);
      await settle(page);
    }
  });

  test('leaves what is inside a card within reach', async ({ page }) => {
    await openStory(page, 'data-card--motion');
    const target = card(page, 'link');
    // The layer that keeps the pressed area lies behind the content.
    const hit = await target.evaluate((node) => {
      const { x, y, width, height } = node.firstElementChild!.getBoundingClientRect();
      return document.elementFromPoint(x + width / 2, y + height / 2) === node.firstElementChild;
    });
    expect(hit).toBe(true);
  });

  test('a pressed card does not make its box scroll', async ({ page }) => {
    await openStory(page, 'data-card--motion');
    for (const variant of variants) {
      const target = card(page, variant);
      // Flush against the sides of a scrolling box.
      await target.evaluate((node) => {
        const box = document.createElement('div');
        box.style.cssText = 'overflow: auto; width: 300px; align-self: flex-start';
        node.before(box);
        box.append(node);
      });
      await target.hover();
      await page.mouse.down();
      await settle(page);
      expect(
        await target.evaluate((node) => {
          const box = node.parentElement!;
          return [box.scrollWidth - box.clientWidth, box.scrollHeight - box.clientHeight];
        }),
        variant,
      ).toEqual([0, 0]);
      await page.mouse.up();
    }
  });
});

test.describe('keyboard and focus', () => {
  for (const theme of themes) {
    test(`shows focus on every variant and the link, ${theme}`, async ({ page }) => {
      await openStory(page, 'data-card--motion', { theme });
      for (const id of [...variants, 'link']) {
        const target = card(page, id);
        await tabTo(page, target);
        await settle(page);
        await expectFocusVisible(target);
      }
    });
  }

  test('one stop per card, in reading order', async ({ page }) => {
    await openStory(page, 'data-card--motion');
    const stops = await tabSequence(page, 6);
    expect(stops.map((stop) => stop.split(' ')[1]!.replaceAll('"', ''))).toEqual([
      'Toggle',
      'elevatedHover,',
      'softHover,',
      'outlinedHover,',
      'flatHover,',
      'LinkThe',
    ]);
  });

  test('Enter and Space press a button card, Enter follows a link card', async ({ page }) => {
    await openStory(page, 'data-card--motion');
    const elevated = card(page, 'elevated');
    await elevated.evaluate((node) => {
      node.addEventListener('click', () => {
        node.dataset.clicks = String(Number(node.dataset.clicks ?? 0) + 1);
      });
    });
    await tabTo(page, elevated);
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    await expect(elevated).toHaveAttribute('data-clicks', '2');
    await tabTo(page, card(page, 'link'));
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#card$/);
  });

  test('is named by its title and text, with a space between', async ({ page }) => {
    await openStory(page, 'data-card--motion');
    await expect(card(page, 'elevated')).toHaveAccessibleName(
      'elevated Hover, press and tab to this card.',
      { ignoreCase: true },
    );
    await expect(card(page, 'link')).toHaveAccessibleName('Link The same card as a link.');
  });
});

test.describe('forced colours', () => {
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');
  test.use(emulate.forcedColors);

  const outline = (element: Locator) =>
    element.evaluate((node) => {
      const style = getComputedStyle(node);
      return `${style.outlineStyle} ${style.outlineWidth} ${style.outlineOffset} ${style.outlineColor}`;
    });

  test('has an edge, and focus apart from it', async ({ page }) => {
    await openStory(page, 'data-card--motion', { forcedColors: true });
    for (const id of [...variants, 'link']) {
      const target = card(page, id);
      const resting = await outline(target);
      expect(resting, id).toContain('solid 1px -1px');
      await tabTo(page, target);
      await settle(page);
      const focused = await outline(target);
      expect(focused, id).toContain('solid 2px 2px');
      // The highlight colour, not only a wider line.
      expect(focused.split('px ').at(-1), id).not.toBe(resting.split('px ').at(-1));
      await expectFocusVisible(target);
    }
  });

  test('a plain card keeps its edge, drawn as one', async ({ page }) => {
    await openStory(page, 'data-card--variants', { forcedColors: true });
    for (const element of await page.locator('#storybook-root .rounded-xl.p-5').all()) {
      expect(await outline(element)).toContain('solid 1px -1px');
    }
  });

  test('greys out a disabled card, text included', async ({ page }) => {
    await openStory(page, 'data-card--motion', { forcedColors: true });
    const target = card(page, 'outlined');
    const colors = () =>
      target.evaluate((node) =>
        [node, ...node.children].map((element) => getComputedStyle(element).color),
      );
    const enabled = await colors();
    await page.getByRole('button', { name: 'Toggle disabled' }).click();
    await settle(page);
    const disabled = await colors();
    for (const [index, color] of disabled.entries()) expect(color).not.toBe(enabled[index]);
    expect(new Set(disabled).size).toBe(1);
    await expect(target).toHaveCSS('opacity', '1');
  });
});

/** Text that sticks out of its card, and cards that stick out of the page. */
const overflowing = (page: Page) =>
  page.locator('#storybook-root .rounded-xl.p-5').evaluateAll((cards) =>
    cards.flatMap((element) => {
      const { left, right } = element.getBoundingClientRect();
      const outside = left < -0.5 || right > document.documentElement.clientWidth + 0.5;
      return element.scrollWidth > element.clientWidth || outside ? [element.textContent] : [];
    }),
  );

test.describe('layout', () => {
  test('parts that are missing or empty leave no space', async ({ page }) => {
    await openStory(page, 'data-card--missing-parts');
    for (const id of ['title-only', 'description-only', 'actions-only']) {
      const space = await card(page, id).evaluate((node) => {
        const shown = [...node.children].filter((child) => child.getClientRects().length > 0);
        const content = shown.reduce((sum, child) => sum + child.getBoundingClientRect().height, 0);
        return [shown.length, node.getBoundingClientRect().height - content];
      });
      // One part, and 20px of padding above and below it.
      expect(space, id).toEqual([1, 40]);
    }
  });

  test('keeps its content at the top when stretched', async ({ page }) => {
    await openStory(page, 'data-card--motion');
    const target = card(page, 'elevated');
    const offset = await target.evaluate((node) => {
      node.style.height = '400px';
      return node.firstElementChild!.getBoundingClientRect().top - node.getBoundingClientRect().top;
    });
    expect(offset).toBe(20);
  });

  test('right to left starts the text on the right', async ({ page }) => {
    await openStory(page, 'data-card--motion', { dir: 'rtl' });
    for (const id of [...variants, 'link']) {
      // The gap between the text itself, not its box, and the card's sides.
      const [left, right] = await card(page, id).evaluate((node) => {
        const range = document.createRange();
        range.selectNodeContents(node.firstElementChild!);
        const text = range.getBoundingClientRect();
        const box = node.getBoundingClientRect();
        return [text.left - box.left, box.right - text.right];
      });
      const padding = id === 'outlined' ? 21 : 20;
      expect(Math.abs(right! - padding), id).toBeLessThanOrEqual(1);
      expect(left, id).toBeGreaterThan(40);
    }
  });

  for (const [name, settings] of [
    ['320px wide', emulate.reflow],
    ['200% zoom', emulate.zoom200],
  ] as const) {
    test.describe(name, () => {
      test.use(settings);

      for (const dir of ['ltr', 'rtl'] as const) {
        test(`nothing sticks out, ${dir}`, async ({ page }) => {
          for (const story of [
            'playground',
            'long-content',
            'missing-parts',
            'examples',
            'as-link',
          ]) {
            await openStory(page, `data-card--${story}`, { dir });
            await expectNoHorizontalScroll(page);
            expect(await overflowing(page), story).toEqual([]);
          }
        });
      }
    });
  }

  test('an action keeps its words whole', async ({ page }) => {
    await openStory(page, 'data-card--long-content');
    const button = page.getByRole('button', { name: 'Dismiss' });
    expect((await button.boundingBox())!.height).toBe(32);
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('works with taps and is big enough to hit', async ({ page }) => {
    await openStory(page, 'data-card--motion');
    const elevated = card(page, 'elevated');
    await elevated.evaluate((node) => {
      node.addEventListener('click', () => (node.dataset.tapped = ''));
    });
    await expectTargetSize(page.locator('#storybook-root').getByRole('button'));
    await expectTargetSize(card(page, 'link'));
    await elevated.tap();
    await expect(elevated).toHaveAttribute('data-tapped', '');
    await card(page, 'link').tap();
    await expect(page).toHaveURL(/#card$/);
  });
});
