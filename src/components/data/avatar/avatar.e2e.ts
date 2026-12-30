import type { Locator, Page } from '@playwright/test';

import {
  checkStoriesA11y,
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
  type AnalyzeOptions,
  type StoryOptions,
} from '../../../test/browser';

const member = (name: string) => `[data-testid=group] > [data-list-key$="$${name}"]`;
const members = (...names: string[]) => ({
  ...Object.fromEntries(names.map((name) => [name, member(name)])),
  after: '[data-testid=after]',
});

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const press = (page: Page, name: string) => button(page, name).click();

async function openMotion(page: Page, options: StoryOptions = {}) {
  await openStory(page, 'data-avatar--motion', options);
  await expect(page.locator('[data-testid=group] > *')).toHaveCount(3);
  // The recorder rewinds what is already running.
  await settle(page);
}

async function record(
  page: Page,
  targets: Record<string, string>,
  action: () => Promise<unknown>,
  options?: AnalyzeOptions,
) {
  const recording = await recordMotion(page, { targets, action });
  await expectSmooth(recording, options);
  await settle(page);
  return recording;
}

// A change of mind halfway goes back the way it came, on purpose. Jumps, a wrong
// last frame and anything appearing or vanishing at once still fail.
const reversed: AnalyzeOptions = { ignore: ['jitter', 'backward', 'overshoot', 'flicker'] };

/** Where the avatars of the row are drawn, and what the row holds. */
const row = (page: Page) =>
  page.locator('[data-testid=group]').evaluate((group) =>
    [...group.children].map((child) => ({
      text: child.textContent,
      exiting: child.hasAttribute('data-exiting'),
      x: Math.round(child.getBoundingClientRect().x),
    })),
  );

/** Attribute and opacity of the pictures, on every frame until the action has played out. */
async function pictureFrames(picture: Locator, action: () => Promise<unknown>) {
  const handle = await picture.evaluateHandle((avatar) => {
    const watch = { done: false, frames: [] as { src: string | null; opacity: number }[][] };
    const tick = () => {
      watch.frames.push(
        [...avatar.querySelectorAll('img')].map((image) => {
          let opacity = 1;
          for (let node: Element | null = image; node && node !== avatar; node = node.parentElement) {
            opacity *= Number(getComputedStyle(node).opacity);
          }
          return { src: image.getAttribute('src'), opacity };
        }),
      );
      if (!watch.done) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return watch;
  });
  // Long fades: a busy machine can miss all of a short one between two frames.
  await picture.page().addStyleTag({ content: '* { transition-duration: 1s !important; }' });
  await action();
  await settle(picture.page());
  return handle.evaluate((watch) => {
    watch.done = true;
    return watch.frames;
  });
}

test('has accessible stories in both themes', async ({ page }) => {
  await checkStoriesA11y(page, 'Data/Avatar');
});

test('reads a name once, and no initials next to a written one', async ({ page }) => {
  await openStory(page, 'data-avatar--next-to-a-name');
  await expect(page.locator('#storybook-root ul')).toMatchAriaSnapshot(`
    - list:
      - listitem: Online Anna Kowalska
      - listitem: Marek Nowak
  `);

  await openStory(page, 'data-avatar--examples');
  await expect(page.getByRole('img', { name: 'Anna Kowalska, Online' })).toBeVisible();
  // In a group without names the initials are all there is.
  await expect(page.getByRole('group', { name: 'Members' })).toMatchAriaSnapshot(`
    - group "Members": AK MN JS PW +5
  `);
});

for (const dir of ['ltr', 'rtl'] as const) {
  test.describe(`group motion, ${dir}`, () => {
    test.beforeEach(({ page }) => openMotion(page, { dir }));

    test('joining at the end and at the start', async ({ page }) => {
      await record(page, members('AK', 'MN', 'JS', 'M1'), () => press(page, 'Add'));
      await record(page, members('M2', 'AK', 'MN', 'JS', 'M1'), () => press(page, 'Add first'));
    });

    test('leaving at the start and at the end', async ({ page }) => {
      await record(page, members('AK', 'MN', 'JS'), () => press(page, 'Remove first'));
      await record(page, members('MN', 'JS'), () => press(page, 'Remove last'));
      // The last one out: the row closes.
      await record(page, members('MN'), () => press(page, 'Remove last'));
      expect(await row(page)).toEqual([]);
      await record(page, members('M1'), () => press(page, 'Add'));
    });

    test('changing places', async ({ page }) => {
      await record(page, members('AK', 'MN', 'JS'), () => press(page, 'Reverse'), {
        // The one in the middle stays where it is.
        ignore: ['missing'],
      });
    });

    test('the rest joining and leaving', async ({ page }) => {
      await record(page, members('AK', 'JS', 'rest'), () => press(page, 'Toggle rest'));
      await record(page, members('AK', 'JS', 'rest'), () => press(page, 'Toggle rest'));
    });

    test('coming back before it has left', async ({ page }) => {
      await record(page, members('AK', 'MN', 'JS', 'rest'), () => press(page, 'Toggle rest'));
      await record(
        page,
        members('AK', 'MN', 'JS', 'rest'),
        async () => {
          await press(page, 'Toggle rest');
          await page.waitForTimeout(200);
          await press(page, 'Toggle rest');
        },
        reversed,
      );
    });

    test('a second change halfway through the first', async ({ page }) => {
      await record(
        page,
        members('AK', 'MN', 'JS', 'M1'),
        async () => {
          await press(page, 'Add');
          await page.waitForTimeout(200);
          await press(page, 'Remove first');
          await page.waitForTimeout(200);
          await press(page, 'Remove last');
        },
        reversed,
      );
      expect((await row(page)).map((item) => item.text)).toEqual(['MN', 'JS']);
    });

    test('many quick changes end in a clean row', async ({ page }) => {
      for (let index = 0; index < 6; index++) {
        await press(page, 'Add');
        await press(page, 'Remove first');
        await press(page, 'Toggle rest');
      }
      await settle(page);
      await expect(page.locator('[data-testid=group] > *')).toHaveCount(3);
      const items = await row(page);
      expect(items.every((item) => !item.exiting)).toBe(true);
      const steps = items.slice(1).map((item, index) => Math.abs(item.x - items[index]!.x));
      expect(steps).toEqual([34, 34]);
      await expect(page.locator('[data-testid=group]')).not.toHaveAttribute('style');
    });
  });
}

test('a picture and its status dot fade in and out', async ({ page }) => {
  await openMotion(page);
  const person = page.getByTestId('person');
  const targets = {
    picture: '[data-testid=person] img',
    dot: '[data-testid=person] [data-slot=avatar-status]',
  };
  await record(page, targets, async () => {
    await press(page, 'Toggle picture and status');
    await person.locator('img').waitFor();
  });
  await record(page, targets, async () => {
    await press(page, 'Toggle picture and status');
    await person.locator('img').waitFor({ state: 'detached' });
  });
});

test('a picture stays drawn while it fades out', async ({ page }) => {
  await openMotion(page);
  const person = page.getByTestId('person');
  await press(page, 'Toggle picture and status');
  await person.locator('img').waitFor();
  await settle(page);

  const frames = await pictureFrames(person, () => press(page, 'Toggle picture and status'));
  const visible = frames.flat().filter((image) => image.opacity > 0.01);
  expect(visible.some((image) => image.opacity < 0.9)).toBe(true);
  expect(visible.every((image) => image.src !== null)).toBe(true);
});

test('one picture fades over to another', async ({ page }) => {
  await openMotion(page);
  const person = page.getByTestId('person');
  await press(page, 'Toggle picture and status');
  await person.locator('img').waitFor();
  await settle(page);

  const first = await person.locator('img').getAttribute('src');
  const frames = await pictureFrames(person, () => press(page, 'Change picture'));
  // The first one is never swapped under its own element.
  const fading = frames.flat().filter((image) => image.src === first);
  expect(fading.some((image) => image.opacity > 0.05 && image.opacity < 0.95)).toBe(true);
  await expect(person.locator('img')).toHaveCount(1);
  await expect(person.locator('img')).not.toHaveAttribute('src', first!);
});

test('a picture and its dot turn back halfway', async ({ page }) => {
  await openMotion(page);
  const person = page.getByTestId('person');
  const targets = {
    picture: '[data-testid=person] img',
    dot: '[data-testid=person] [data-slot=avatar-status]',
  };
  const twice = async () => {
    await press(page, 'Toggle picture and status');
    await person.locator('img').waitFor();
    await page.waitForTimeout(200);
    await press(page, 'Toggle picture and status');
    await page.waitForTimeout(200);
    await press(page, 'Toggle picture and status');
  };
  await record(page, targets, twice, reversed);
  await expect(person.locator('img')).toHaveCount(1);
});

test('toggling a picture quickly ends right', async ({ page }) => {
  await openMotion(page);
  const person = page.getByTestId('person');
  for (let index = 0; index < 5; index++) await press(page, 'Toggle picture and status');
  await settle(page);
  await expect(person.locator('img')).toHaveCount(1);
  await expect(person.locator('img')).toHaveCSS('opacity', '1');
  await press(page, 'Toggle picture and status');
  await expect(person.locator('img')).toHaveCount(0);
  await settle(page);
  await expect(person).toHaveText('AK');
});

test('new content fades over the old', async ({ page }) => {
  await openMotion(page);
  await record(page, members('AK', 'JS', 'rest'), () => press(page, 'Count up'));
  const rest = member('rest');
  await record(
    page,
    { old: `${rest} [data-layer="+1"]`, next: `${rest} [data-layer="+2"]` },
    () => press(page, 'Count up'),
  );
  await record(
    page,
    {
      user: '[data-testid=nameless] [data-layer=":user"]',
      picture: '[data-testid=nameless] [data-layer=":picture"]',
    },
    () => press(page, 'Toggle missing picture'),
  );
});

test('one icon fades over to another', async ({ page }) => {
  await openMotion(page);
  const kind = '[data-testid=kind]';
  await record(
    page,
    { old: `${kind} [data-layer=":icon:Users"]`, next: `${kind} [data-layer=":icon:Bot"]` },
    () => press(page, 'Change icon'),
  );
});

test('wrapped members join and leave as the others do', async ({ page }) => {
  await openStory(page, 'data-avatar--linked');
  await settle(page);
  const link = (name: string) => `[data-testid=group] > a[href="#${name}"]`;
  const targets = { AK: link('AK'), MN: link('MN'), JS: link('JS') };
  await record(page, targets, () => press(page, 'Remove first'));
  await record(page, { MN: link('MN'), JS: link('JS'), PW: link('PW') }, () => press(page, 'Add'));
});

test('a wrapped member takes keyboard focus, and shows it', async ({ page }) => {
  await openStory(page, 'data-avatar--linked');
  const link = page.getByRole('link', { name: 'Marek Nowak' });
  await tabTo(page, link);
  await expectFocusVisible(link);
});

test('a kept picture is not seen before it has loaded', async ({ page }) => {
  let answer = () => {};
  const asked = new Promise<void>((resolve) => (answer = resolve));
  await page.route('**/lazy-picture.svg', async (route) => {
    await asked;
    await route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72"><rect width="72" height="72" fill="#7a9e7e"/></svg>',
    });
  });
  await openStory(page, 'data-avatar--lazy');
  await press(page, 'Toggle picture');
  const picture = page.getByTestId('lazy').locator('img');
  await expect(picture).toHaveAttribute('data-loading');
  await expect(picture).toHaveCSS('opacity', '0');
  await record(page, { picture: '[data-testid=lazy] img' }, async () => {
    answer();
    await expect(picture).not.toHaveAttribute('data-loading');
  });
  await expect(picture).toHaveCSS('opacity', '1');
});

test('a count reads left to right in a right-to-left row', async ({ page }) => {
  await openStory(page, 'data-avatar--examples', { dir: 'rtl' });
  // Where the plus is drawn, against the digit.
  const [plus, digit] = await page.getByText('+5', { exact: true }).evaluate((element) =>
    [0, 1].map((index) => {
      const range = document.createRange();
      range.setStart(element.firstChild!, index);
      range.setEnd(element.firstChild!, index + 1);
      return range.getBoundingClientRect().x;
    }),
  );
  expect(plus).toBeLessThan(digit!);
});

test('a count that changes again before it has faded in', async ({ page }) => {
  await openMotion(page);
  await press(page, 'Count up');
  await settle(page);
  const rest = member('rest');
  await record(
    page,
    { first: `${rest} [data-layer="+1"]`, last: `${rest} [data-layer="+3"]` },
    async () => {
      await press(page, 'Count up');
      await page.waitForTimeout(150);
      await press(page, 'Count up');
    },
  );
  await expect(page.locator(`${rest} [data-layer]`)).toHaveCount(1);
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('a row only fades', async ({ page }) => {
    await openMotion(page);
    const still: AnalyzeOptions = { reducedMotion: true };
    await record(page, members('AK', 'MN', 'JS', 'M1'), () => press(page, 'Add'), still);
    await record(page, members('AK', 'MN', 'JS', 'M1'), () => press(page, 'Remove first'), still);
    await record(page, members('MN', 'JS', 'M1'), () => press(page, 'Remove last'), still);
    await record(page, members('MN', 'JS', 'rest'), () => press(page, 'Toggle rest'), still);
  });

  test('a picture and the dot only fade', async ({ page }) => {
    await openMotion(page);
    const targets = {
      picture: '[data-testid=person] img',
      dot: '[data-testid=person] [data-slot=avatar-status]',
    };
    await record(
      page,
      targets,
      async () => {
        await press(page, 'Toggle picture and status');
        await page.locator(targets.picture).waitFor();
      },
      { reducedMotion: true },
    );
  });
});

test('the dot sits at the end, on either side', async ({ page }) => {
  for (const dir of ['ltr', 'rtl'] as const) {
    await openStory(page, 'data-avatar--examples', { dir });
    const avatar = page.getByRole('img', { name: 'Anna Kowalska, Online' });
    const box = (await avatar.boundingBox())!;
    const dot = (await avatar.locator('[data-slot=avatar-status]').boundingBox())!;
    if (dir === 'ltr') expect(dot.x + dot.width).toBeCloseTo(box.x + box.width, 0);
    else expect(dot.x).toBeCloseTo(box.x, 0);
  }
});

test.describe('forced colours', () => {
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');
  test.use(emulate.forcedColors);

  test('keeps the circle and the dot', async ({ page }) => {
    await openStory(page, 'data-avatar--examples', { forcedColors: true });
    const avatar = page.getByRole('img', { name: 'Anna Kowalska, Online' });
    const ring = await avatar.evaluate((element) => {
      const style = getComputedStyle(element, '::after');
      return [style.borderTopStyle, style.borderTopWidth];
    });
    expect(ring).toEqual(['solid', '1px']);
    const [dot, canvas] = await avatar.evaluate((element) => [
      getComputedStyle(element.querySelector('.bg-success')!).backgroundColor,
      getComputedStyle(element).backgroundColor,
    ]);
    expect(dot).not.toBe(canvas);
    expect(dot).not.toBe('rgba(0, 0, 0, 0)');
  });
});

for (const [name, settings] of [
  ['200% zoom', emulate.zoom200],
  ['320px', emulate.reflow],
] as const) {
  test.describe(name, () => {
    test.use(settings);

    test('nothing scrolls sideways', async ({ page }) => {
      for (const story of ['content', 'examples', 'linked', 'motion', 'next-to-a-name']) {
        await openStory(page, `data-avatar--${story}`);
        await test.step(story, () => expectNoHorizontalScroll(page));
      }
    });
  });
}

test.describe('touch', () => {
  test.use(emulate.touch);

  test('a tap changes the row as a click does', async ({ page, browserName }) => {
    test.skip(browserName === 'firefox', 'tap() needs hasTouch, which works the same here');
    await openMotion(page);
    await button(page, 'Add').tap();
    await expect(page.locator('[data-testid=group] > *')).toHaveCount(4);
  });
});

test('a status eases into the next one, and offline opens into a ring', async ({ page }) => {
  await openStory(page, 'data-avatar--statuses');
  await settle(page);
  const avatar = page.getByTestId('changing');
  const dot = avatar.locator('[data-slot=avatar-status] > span').first();
  const look = () =>
    dot.evaluate((element) => ({
      fill: getComputedStyle(element).backgroundColor,
      hole: getComputedStyle(element, '::after').opacity,
    }));
  const seen = [(await look()).fill];
  for (const name of ['Away', 'Busy', 'Offline']) {
    await page.getByRole('button', { name: 'Change status' }).click();
    await expect(avatar).toHaveAccessibleName(`Marek Nowak, ${name}`);
    // It is on its way there, not there at once.
    const running = await dot.evaluate((element) =>
      element
        .getAnimations({ subtree: true })
        .map((animation) => (animation as CSSTransition).transitionProperty),
    );
    expect(running).toContain('background-color');
    await settle(page);
    seen.push((await look()).fill);
    expect((await look()).hole).toBe(name === 'Offline' ? '1' : '0');
  }
  expect(new Set(seen).size).toBe(4);
});

test('the statuses are accessible in the dark', async ({ page }) => {
  await openStory(page, 'data-avatar--statuses', { theme: 'dark' });
  await expectNoAxeViolations(page);
});

test('no avatar of a group covers the initials under it', async ({ page }) => {
  for (const dir of ['ltr', 'rtl'] as const) {
    await openStory(page, 'data-avatar--groups', { dir });
    await settle(page);
    const covered = await page.evaluate((rtl) => {
      return [...document.querySelectorAll('[role=group]')].flatMap((group) => {
        const avatars = [...group.querySelectorAll('[data-list-key]')];
        return avatars.slice(0, -1).flatMap((avatar, index) => {
          const range = document.createRange();
          range.selectNodeContents(avatar.querySelector('[data-layer]')!);
          const text = range.getBoundingClientRect();
          const next = avatars[index + 1]!.getBoundingClientRect();
          // How far the next one reaches over the letters.
          const over = rtl ? next.right - text.left : text.right - next.left;
          const name = `${group.ariaLabel} ${avatar.textContent}`;
          return over > 0.5 ? [`${name} ${over.toFixed(1)}px`] : [];
        });
      });
    }, dir === 'rtl');
    expect(covered).toEqual([]);
  }
});
