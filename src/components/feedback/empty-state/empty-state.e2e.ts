// EmptyState in real browsers. Not covered here: what a screen reader says when
// one with `role="status"` changes, which needs a person with NVDA and
// VoiceOver. It has no keys, swipes, loops, disabled or loading state of its
// own, and it is not a form control.
import type { Page } from '@playwright/test';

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
} from '../../../test/browser';

const story = (name: string) => `feedback-empty-state--${name}`;
const root = '#storybook-root [data-variant]';
const emptyState = (page: Page) => page.locator(root);
// Not the one on its way out.
const heading = (page: Page) => page.locator(`${root} h3:not([inert] *)`);
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

// Turning back is meant to move against the first direction.
const turning: AnalyzeOptions = { ignore: ['jitter', 'backward', 'overshoot'] };

// The content of one type, old or new, found by its icon.
const layer = (icon: string) => `${root} > div > div > div:has(svg.lucide-${icon})`;
const layers = {
  data: layer('folder'),
  error: layer('triangle-exclamation-point'),
  results: layer('search'),
};

// The parts that come and go, and what follows the empty state.
const part = (inside: string) => `${root} .motion-reflow:has(${inside})`;
const parts = {
  box: root,
  after: '#storybook-root p.text-body-md',
};
const partOf = {
  icon: part('> div > [aria-hidden]'),
  title: part('h3'),
  description: part('> div.text-text-muted'),
  children: part('.bg-row'),
  action: part('button'),
};

// Counts the layers that fade, by the part they are in.
const watchFades = (page: Page) =>
  page.evaluate(() => {
    const faded = { title: 0, description: 0, icon: 0, children: 0, action: 0 };
    Object.assign(window, { faded });
    document.addEventListener('transitionrun', (event) => {
      const target = event.target as Element;
      if (event.propertyName !== 'opacity' || !target.matches('.motion-fade')) return;
      if (target.closest('h3')) faded.title++;
      else if (target.closest('[aria-hidden]')) faded.icon++;
      else if (target.closest('.text-text-muted')) faded.description++;
      else if (target.querySelector('button')) faded.action++;
      else if (target.querySelector('.bg-row')) faded.children++;
    });
  });
const fades = (page: Page) =>
  page.evaluate(() => (window as unknown as { faded: Record<string, number> }).faded);

test('is as high as drawn', async ({ page }) => {
  await openStory(page, story('variants'));
  await settle(page);
  const heights = await emptyState(page).evaluateAll((all) =>
    all.map((element) => element.getBoundingClientRect().height),
  );
  expect(heights).toEqual([255, 255, 255, 180, 180, 180]);
});

test('takes a colour of your own, in both themes', async ({ page }) => {
  for (const theme of ['light', 'dark'] as const) {
    for (const iconColor of ['rebeccapurple', 'tomato']) {
      await openStory(page, story('playground'), { theme, args: { iconColor } });
      await settle(page);
      const colours = await emptyState(page)
        .locator('[aria-hidden]')
        .first()
        .evaluate((element, colour) => {
          const probe = document.body.appendChild(document.createElement('span'));
          probe.style.color = colour;
          const own = getComputedStyle(probe).color;
          probe.remove();
          const style = getComputedStyle(element);
          const glyph = getComputedStyle(element.querySelector('svg')!).color;
          return { own, icon: style.color, glyph, circle: style.backgroundColor };
        }, iconColor);
      expect(colours.icon).toBe(colours.own);
      expect(colours.glyph).toBe(colours.own);
      // A pale tint of it, not the fill of the tone.
      expect(colours.circle).toMatch(/0\.14\)$/);
    }
  }
});

// Colours are not in a motion recording: ask which transitions run.
for (const reducedMotion of [false, true]) {
  const name = reducedMotion ? ', under reduced motion too' : '';
  test(`eases a change of colour${name}`, async ({ page }) => {
    await openStory(page, story('playground'), { reducedMotion });
    await settle(page);
    const circle = emptyState(page).locator('.motion-reflow [aria-hidden]').first();
    for (const args of [{ tone: 'success' }, { iconColor: 'tomato' }]) {
      await circle.evaluate((element) => {
        const run: string[] = [];
        Object.assign(window, { run });
        element.addEventListener('transitionrun', (event) => {
          if (event.target === element) run.push((event as TransitionEvent).propertyName);
        });
      });
      await page.evaluate((updatedArgs) => {
        const { __STORYBOOK_ADDONS_CHANNEL__: channel } = window as unknown as {
          __STORYBOOK_ADDONS_CHANNEL__: { emit(event: string, data: unknown): void };
        };
        channel.emit('updateStoryArgs', {
          storyId: 'feedback-empty-state--playground',
          updatedArgs,
        });
      }, args);
      await expect
        .poll(() => page.evaluate(() => (window as unknown as { run: string[] }).run))
        .toEqual(expect.arrayContaining(['color', 'background-color']));
    }
  });
}

test('lays custom content between the description and the action', async ({ page }) => {
  await openStory(page, story('custom-content'));
  await settle(page);
  const box = emptyState(page).first();
  const boxes = await Promise.all(
    [box.getByText('These formats work.'), box.getByRole('list'), box.getByRole('button')].map(
      async (locator) => (await locator.boundingBox())!,
    ),
  );
  const [description, list, action] = boxes;
  expect(list!.y).toBeGreaterThanOrEqual(description!.y + description!.height + 11);
  expect(action!.y).toBeGreaterThanOrEqual(list!.y + list!.height + 11);
  await tabTo(page, box.getByRole('button'));
  await expectFocusVisible(box.getByRole('button'));
  // The room the empty state gives its parts is not passed on to yours.
  expect(
    await box
      .getByRole('list')
      .evaluate((element) => getComputedStyle(element).getPropertyValue('--collapse-gap')),
  ).toBe('');
});

for (const slowDown of [1, 4]) {
  test(`fades and takes its room with it, slowed ${slowDown} times`, async ({ page }) => {
    await openStory(page, story('appearing'));
    const targets = { box: root, after: parts.after };
    // At real speed, the last frame the box can be seen in is the first big step
    // of its closing room: its height is read from what follows it.
    const options: AnalyzeOptions = slowDown === 1 ? { properties: ['y', 'opacity'] } : {};
    for (const name of ['Add a project', 'Remove the project']) {
      await expectSmooth(
        await recordMotion(page, { targets, slowDown, action: () => button(page, name).click() }),
        options,
      );
    }
    await expect(emptyState(page)).toHaveCount(1);
  });
}

test('releases its room also without padding of its own', async ({ page }) => {
  await openStory(page, story('appearing'));
  await emptyState(page).evaluate((element) => element.classList.replace('p-8', 'p-0'));
  await settle(page);
  await expectSmooth(
    await recordMotion(page, {
      targets: { box: root, after: parts.after },
      action: () => button(page, 'Add a project').click(),
    }),
  );
});

test('turns around halfway through leaving', async ({ page }) => {
  await openStory(page, story('appearing'));
  const action = async () => {
    await button(page, 'Add a project').click();
    // Halfway by what is on screen: a sleep reaches another point on a busy machine.
    await page.waitForFunction(
      (selector) => Number(getComputedStyle(document.querySelector(selector)!).opacity) < 0.7,
      root,
    );
    await button(page, 'Remove the project').click();
  };
  await expectSmooth(
    await recordMotion(page, { targets: { box: root, after: parts.after }, action }),
    turning,
  );
  await expect(emptyState(page)).toHaveCSS('opacity', '1');
});

for (const slowDown of [1, 4]) {
  test(`cross-fades a change of type, slowed ${slowDown} times`, async ({ page }) => {
    await openStory(page, story('changing'));
    const changes = [
      ['error', 'data', 'error'],
      ['no-results', 'error', 'results'],
      ['no-data', 'results', 'data'],
    ] as const;
    for (const [name, from, to] of changes) {
      await expectSmooth(
        await recordMotion(page, {
          targets: { box: root, from: layers[from], to: layers[to] },
          slowDown,
          action: () => button(page, name).click(),
        }),
      );
      await expect(page.locator(`${root} h3`)).toHaveCount(1);
    }
  });
}

test('lets every old content fade out when the type changes fast', async ({ page }) => {
  await openStory(page, story('changing'));
  const action = async () => {
    await button(page, 'error').click();
    await page.waitForTimeout(100);
    await button(page, 'no-results').click();
    await page.waitForTimeout(100);
    await button(page, 'no-data').click();
  };
  await expectSmooth(
    await recordMotion(page, { targets: { box: root, ...layers }, action }),
    turning,
  );
  await expect(heading(page)).toHaveText('No projects yet');
});

test('eases its height to content of your own, also halfway', async ({ page }) => {
  await openStory(page, story('changing-custom'));
  const targets = { box: root, around: '#storybook-root .rounded-xl.bg-surface' };
  for (const name of ['Send invites', 'Back']) {
    await expectSmooth(
      await recordMotion(page, { targets, action: () => button(page, name).click() }),
    );
  }
  const action = async () => {
    await button(page, 'Send invites').click();
    await page.waitForTimeout(250);
    await button(page, 'Back').click();
  };
  await expectSmooth(await recordMotion(page, { targets, action }), turning);
  await expect(emptyState(page).getByRole('listitem')).toHaveCount(2);
});

for (const name of ['icon', 'title', 'description', 'children', 'action'] as const) {
  test(`opens and closes the room for its ${name}`, async ({ page }) => {
    await openStory(page, story('parts-changing'));
    const targets = { ...parts, part: partOf[name] };
    const toggle = () => button(page, `Toggle ${name}`).click();
    await expectSmooth(await recordMotion(page, { targets, action: toggle }));
    await expectSmooth(await recordMotion(page, { targets, action: toggle }));
    // There and back again before it has arrived.
    const twice = async () => {
      await toggle();
      await page.waitForTimeout(200);
      await toggle();
    };
    await expectSmooth(await recordMotion(page, { targets, action: twice }), turning);
  });
}

test('cross-fades new text and eases to its height', async ({ page }) => {
  await openStory(page, story('parts-changing'));
  const change = () => button(page, 'Change text').click();
  for (let step = 0; step < 2; step++) {
    await expectSmooth(await recordMotion(page, { targets: parts, action: change }));
  }
  // The old line fades out while the new one fades in: the title, which is plain
  // text, and the description, which has elements among its words.
  await watchFades(page);
  await change();
  await expect
    .poll(() => fades(page))
    .toEqual({ title: 2, description: 2, icon: 0, children: 0, action: 0 });
});

test('cross-fades a replaced icon, content and action in the same state', async ({ page }) => {
  await openStory(page, story('parts-changing'));
  await button(page, 'Toggle children').click();
  await settle(page);
  await watchFades(page);
  const replace = () => button(page, 'Replace parts').click();
  await replace();
  await expect
    .poll(() => fades(page))
    .toEqual({ title: 0, description: 0, icon: 2, children: 2, action: 2 });
  await settle(page);
  // There and back: the new content is taller, and the old button narrower.
  for (let step = 0; step < 2; step++) {
    await expectSmooth(await recordMotion(page, { targets: parts, action: replace }));
  }
});

test('only fades under reduced motion', async ({ page }) => {
  await openStory(page, story('appearing'), { reducedMotion: true });
  // What follows takes the room at once, and nothing of the empty state moves.
  for (const name of ['Add a project', 'Remove the project']) {
    await expectSmooth(
      await recordMotion(page, {
        targets: { box: root },
        action: () => button(page, name).click(),
      }),
      { reducedMotion: true },
    );
  }
  await openStory(page, story('changing-custom'), { reducedMotion: true });
  for (const name of ['Send invites', 'Back']) {
    await expectSmooth(
      await recordMotion(page, {
        targets: { box: root },
        action: () => button(page, name).click(),
      }),
      { reducedMotion: true },
    );
  }
  await openStory(page, story('parts-changing'), { reducedMotion: true });
  for (const name of ['icon', 'title', 'description', 'children', 'action'] as const) {
    for (let step = 0; step < 2; step++) {
      await expectSmooth(
        await recordMotion(page, {
          targets: { ...parts, part: partOf[name] },
          action: () => button(page, `Toggle ${name}`).click(),
        }),
        { reducedMotion: true },
      );
    }
  }
  await expectSmooth(
    await recordMotion(page, { targets: parts, action: () => button(page, 'Change text').click() }),
    { reducedMotion: true },
  );
});

for (const theme of ['light', 'dark'] as const) {
  test(`keeps keyboard focus through a retry, ${theme}`, async ({ page }) => {
    await openStory(page, story('retrying'), { theme });
    await tabTo(page, button(page, 'Try again'));
    await expectFocusVisible(button(page, 'Try again'));
    await page.keyboard.press('Enter');
    await expect(emptyState(page)).toBeFocused();
    await expect(heading(page)).toHaveText('No projects yet');
    await settle(page);
    // The ring eases in and out.
    await expect(emptyState(page)).toHaveCSS('transition-property', /^opacity, box-shadow,/);
    await expectFocusVisible(emptyState(page));
    await emptyState(page).focus();
    await expectNoAxeViolations(page);

    await openStory(page, story('retrying'), { theme });
    await tabTo(page, button(page, 'Try again'));
    await page.keyboard.press('Enter');
    await expect(heading(page)).toHaveText('No projects yet');
    await pressTab(page);
    await expect(button(page, 'New project')).toBeFocused();
    await expect(emptyState(page)).not.toHaveAttribute('tabindex');
  });
}

test('shows no ring when the pointer asked for the retry', async ({ page }) => {
  await openStory(page, story('retrying'));
  await button(page, 'Try again').click();
  await expect(heading(page)).toHaveText('No projects yet');
  await expect(page.locator(`${root}:focus-visible`)).toHaveCount(0);
});

test('never drops focus on <body> when all of it leaves', async ({ page }) => {
  await openStory(page, story('appearing'));
  await tabTo(page, button(page, 'New project'));
  await page.keyboard.press('Enter');
  await expect(button(page, 'Remove the project')).toBeFocused();
  await expect(emptyState(page)).toHaveCount(0);
});

for (const [name, settings] of [
  ['320px', emulate.reflow],
  ['200% zoom', emulate.zoom200],
] as const) {
  test.describe(name, () => {
    test.use(settings);
    for (const dir of ['ltr', 'rtl'] as const) {
      test(`wraps long content, ${dir}`, async ({ page }) => {
        await openStory(page, story('long-content'), { dir });
        await settle(page);
        await expectNoHorizontalScroll(page);
        await expectTargetSize(page.getByRole('button'));
        const spills = await emptyState(page).evaluateAll((all) =>
          all.flatMap((element) => {
            const outer = element.getBoundingClientRect();
            return [...element.querySelectorAll('*:not(svg):not(svg *)')]
              .filter((child) => {
                const range = document.createRange();
                range.selectNodeContents(child);
                return [child.getBoundingClientRect(), range.getBoundingClientRect()].some(
                  (inner) => inner.left < outer.left - 0.5 || inner.right > outer.right + 0.5,
                );
              })
              .map((child) => child.outerHTML.slice(0, 80));
          }),
        );
        expect(spills).toEqual([]);
      });
    }
  });
}

test('stays centred in right-to-left', async ({ page }) => {
  await openStory(page, story('examples'), { dir: 'rtl' });
  await settle(page);
  const off = await emptyState(page).evaluateAll((all) =>
    all.flatMap((element) => {
      const outer = element.getBoundingClientRect();
      return [...element.querySelectorAll('.motion-reflow > div > [aria-hidden], button')].map(
        (child) => {
          const inner = child.getBoundingClientRect();
          return Math.abs(inner.left - outer.left - (outer.right - inner.right));
        },
      );
    }),
  );
  expect(Math.max(...off)).toBeLessThanOrEqual(1);
  await expectNoAxeViolations(page);
});

test.describe('touch', () => {
  test.use(emulate.touch);
  test('runs its action on a tap', async ({ page }) => {
    await openStory(page, story('retrying'));
    await expectTargetSize(button(page, 'Try again'));
    await button(page, 'Try again').tap();
    await expect(heading(page)).toHaveText('No projects yet');
    await button(page, 'New project').tap();
    await expect(heading(page)).toHaveText('Something went wrong');
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('keeps the icon and draws its focus ring', async ({ page }) => {
    await openStory(page, story('retrying'));
    const glyph = emptyState(page).locator('svg').first();
    const colours = await glyph.evaluate((element) => {
      const probe = document.body.appendChild(document.createElement('span'));
      probe.style.color = 'CanvasText';
      const text = getComputedStyle(probe).color;
      probe.remove();
      return { text, icon: getComputedStyle(element).color };
    });
    expect(colours.icon).toBe(colours.text);

    await tabTo(page, button(page, 'Try again'));
    await page.keyboard.press('Enter');
    await expect(heading(page)).toHaveText('No projects yet');
    await settle(page);
    await expect(emptyState(page)).toBeFocused();
    await expectFocusVisible(emptyState(page));
  });
});
