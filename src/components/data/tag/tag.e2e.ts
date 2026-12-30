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
  recordMotion,
  settle,
  tabTo,
  test,
  type AnalyzeOptions,
} from '../../../test/browser';

const id = (name: string) => `[data-testid="${name}"]`;
const x = (page: Page, name: string) => page.getByRole('button', { name: `Remove ${name}` });

const topics = ['Design', 'Engineering', 'Marketing', 'Sales', 'Support', 'Finance', 'Legal'];
const groupTargets = {
  ...Object.fromEntries(topics.map((topic) => [topic, id(topic)])),
  group: id('group'),
  below: `${id('group')} + p`,
};
const items = (page: Page) => page.getByRole('listitem');

/** Records one change and expects it to be smooth. */
async function smooth(
  page: Page,
  targets: Record<string, string>,
  action: () => Promise<unknown>,
  options?: AnalyzeOptions,
) {
  const recording = await recordMotion(page, { targets, action });
  await expectSmooth(recording, options);
  return recording;
}

test.describe('a group', () => {
  test.beforeEach(async ({ page }) => {
    await openStory(page, 'data-tag--group');
    await settle(page);
  });

  for (const name of ['Design', 'Marketing', 'Legal']) {
    test(`removes ${name} smoothly, and the others glide into its place`, async ({ page }) => {
      await smooth(page, groupTargets, () => x(page, name).click());
      await expect(items(page)).toHaveCount(topics.length - 1);
    });
  }

  test('adds tags back smoothly', async ({ page }) => {
    const toggle = page.getByRole('button', { name: 'Toggle Design' });
    await toggle.click();
    await expect(items(page)).toHaveCount(topics.length - 1);
    await settle(page);
    await smooth(page, groupTargets, () => toggle.click());
    await expect(items(page)).toHaveCount(topics.length);
  });

  test('turns round when a tag comes back halfway', async ({ page }) => {
    const toggle = page.getByRole('button', { name: 'Toggle Design' });
    // It goes and comes back: everything may return, nothing may jump.
    await smooth(
      page,
      groupTargets,
      async () => {
        await toggle.click();
        await page.waitForTimeout(150);
        await toggle.click();
      },
      { allowReturn: true },
    );
    await expect(items(page)).toHaveCount(topics.length);
    await expect(page.locator(id('Design'))).toBeVisible();
    await expect(x(page, 'Design')).toBeEnabled();
  });

  test('removes several in a row, each while the last is still leaving', async ({ page }) => {
    const first = page.getByRole('button', { name: 'Remove first' });
    // Each removal gives the others a new place, so they may turn on their way.
    await smooth(
      page,
      groupTargets,
      async () => {
        await first.click();
        await page.waitForTimeout(150);
        await first.click();
        await page.waitForTimeout(150);
        await first.click();
      },
      { ignore: ['backward'] },
    );
    await expect(items(page)).toHaveCount(topics.length - 3);
  });

  test('keeps focus on the tags as they are removed with the keyboard', async ({ page }) => {
    await tabTo(page, x(page, 'Design'));
    await page.keyboard.press('Enter');
    await expect(x(page, 'Engineering')).toBeFocused();
    await expectFocusVisible(x(page, 'Engineering'), page.locator(id('Engineering')));
    for (let index = 1; index < topics.length - 1; index++) await page.keyboard.press('Enter');
    await expect(x(page, 'Legal')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(items(page)).toHaveCount(0);
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
  });

  test('takes a removal by double click once', async ({ page }) => {
    await x(page, 'Design').dblclick();
    await expect(items(page)).toHaveCount(topics.length - 1);
  });
});

// The filters share a line with a label and a button, so the group is only as
// wide as its tags.
for (const dir of ['ltr', 'rtl'] as const) {
  test.describe(`a group as wide as its tags, ${dir}`, () => {
    const targets = { joined: id('Joined in 2026'), full: id('Full time'), clear: id('clear') };

    test.beforeEach(async ({ page }) => {
      await openStory(page, 'data-tag--examples', { dir });
      await settle(page);
    });

    test('takes the button after it along as a tag goes', async ({ page }) => {
      await smooth(page, targets, () => x(page, 'Status: Active').click());
      await expect(items(page)).toHaveCount(2);
    });

    test('empties and fills again smoothly', async ({ page }) => {
      const clear = page.locator(id('clear'));
      await smooth(page, { clear: id('clear') }, () => clear.click());
      await expect(items(page)).toHaveCount(0);
      await smooth(page, { clear: id('clear') }, () => clear.click(), {
        // Its own label changes from "Restore" back to "Clear all".
        ignore: ['backward', 'jitter'],
      });
      await expect(items(page)).toHaveCount(3);
    });
  });
}

test.describe('a tag on its own', () => {
  const targets = { tag: id('tag'), after: id('after') };

  test.beforeEach(async ({ page }) => {
    await openStory(page, 'data-tag--standalone');
    await settle(page);
  });

  test('folds shut and open', async ({ page }) => {
    await smooth(page, targets, () => x(page, 'Standalone tag').click());
    await expect(page.locator(id('tag'))).toHaveCount(0);
    await smooth(page, targets, () => page.getByRole('button', { name: 'Toggle the tag' }).click());
    await expect(x(page, 'Standalone tag')).toBeVisible();
  });

  test('turns round halfway', async ({ page }) => {
    const toggle = page.getByRole('button', { name: 'Toggle the tag' });
    await smooth(
      page,
      targets,
      async () => {
        await toggle.click();
        await page.waitForTimeout(200);
        await toggle.click();
      },
      { allowReturn: true },
    );
    await expect(x(page, 'Standalone tag')).toBeVisible();
  });
});

test.describe('changes inside a tag', () => {
  test.beforeEach(async ({ page }) => {
    await openStory(page, 'data-tag--motion');
    await settle(page);
  });

  for (const name of ['Next label', 'Toggle X', 'Toggle icon']) {
    test(`${name} eases, there and back`, async ({ page }) => {
      const button = page.getByRole('button', { name });
      const targets = { tag: id('tag') };
      await smooth(page, targets, () => button.click());
      await smooth(page, targets, () => button.click());
      await smooth(page, targets, () => button.click());
    });
  }
});

/**
 * Where elements are in every painted frame, with the animations slowed down.
 * The glide of a chip that changes line is set in an animation frame after the
 * one `recordMotion` measures in, which would read a layout that is never
 * painted. This reads after each frame.
 */
async function paintedFrames(page: Page, selector: string, action: () => Promise<unknown>) {
  const frames = await page.evaluateHandle((selector) => {
    const root = document.documentElement.style;
    root.setProperty('--lurt-duration-quick', '600ms');
    root.setProperty('--lurt-duration-base', '1440ms');
    const seen: { x: number; y: number }[][] = [];
    const after = new MessageChannel();
    after.port1.onmessage = () => {
      const elements = [...document.querySelectorAll(selector)];
      seen.push(elements.map((element) => element.getBoundingClientRect().toJSON()));
    };
    const tick = () => {
      after.port2.postMessage(null);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return seen;
  }, selector);
  await action();
  await page.waitForTimeout(300);
  await settle(page);
  await page.waitForTimeout(100);
  return frames.jsonValue();
}

test.describe('choice chips', () => {
  const chips = ['All', 'Design', 'Engineering', 'Marketing', 'Sales', 'Support'];
  const chip = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
  const targets = (page: Page) =>
    page.locator(`${id('group')} > [data-tag-item]`).evaluateAll((all) =>
      Object.fromEntries(
        all.map((item, index) => {
          item.setAttribute('data-probe', String(index));
          return [item.textContent!, `[data-probe="${index}"] > button`];
        }),
      ),
    );

  test.beforeEach(async ({ page }) => {
    await openStory(page, 'data-choice-chip--filters');
    await settle(page);
  });

  /** Room for every chip on one line: a change of line is measured further down. */
  const oneLine = async (page: Page) => {
    await page.locator(id('group')).evaluate((group) => {
      group.parentElement!.style.width = '50rem';
    });
    await settle(page);
  };

  for (const name of chips) {
    test(`${name} is selected and unselected smoothly`, async ({ page }) => {
      await oneLine(page);
      const all = { ...(await targets(page)), below: `${id('group')} + p` };
      await smooth(page, all, () => chip(page, name).click());
      await smooth(page, all, () => chip(page, name).click());
    });
  }

  test('glide to another line rather than jump there', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
    await page.evaluate(() => {
      // A ResizeObserver on an ancestor, as an app may have.
      new ResizeObserver(() => {}).observe(document.body);
      window.addEventListener('error', (event) => console.error(event.message));
    });
    const all = chip(page, 'All');
    const moving = `${id('group')} [data-slot=choice-chip], ${id('group')} + p`;
    // "All" takes room: "Engineering" no longer fits beside it, and the row grows.
    for (const down of [true, false]) {
      const frames = await paintedFrames(page, moving, () => all.click());
      const tops = frames.map((boxes) => boxes[2]!.y);
      const travel = tops.at(-1)! - tops[0]!;
      expect(Math.sign(travel), 'Engineering did not change line').toBe(down ? 1 : -1);
      // It is seen on its way between the lines.
      expect(new Set(tops.map(Math.round)).size).toBeGreaterThan(10);
      for (let frame = 1; frame < frames.length; frame++) {
        for (const [index, box] of frames[frame]!.entries()) {
          const last = frames[frame - 1]![index]!;
          const step = Math.hypot(box.x - last.x, box.y - last.y);
          expect(step, `element ${index} jumped in frame ${frame}`).toBeLessThan(30);
        }
      }
    }
    expect(errors).toEqual([]);
  });

  test('keep up with a press taken back halfway', async ({ page }) => {
    await oneLine(page);
    const all = await targets(page);
    const marketing = chip(page, 'Marketing');
    await smooth(
      page,
      all,
      async () => {
        await marketing.click();
        await page.waitForTimeout(100);
        await marketing.click();
      },
      { allowReturn: true },
    );
  });

  test('show keyboard focus', async ({ page }) => {
    await tabTo(page, chip(page, 'All'));
    await expectFocusVisible(chip(page, 'All'));
    await page.keyboard.press('Space');
    await expect(chip(page, 'All')).toHaveAttribute('aria-pressed', 'true');
    await expectTargetSize(page.locator('[data-slot=choice-chip]'));
  });
});

test.describe('in a toggle group', () => {
  test('arrows move between chips, Space selects', async ({ page }) => {
    await openStory(page, 'data-choice-chip--in-toggle-group');
    const chip = (name: string) => page.getByRole('button', { name, exact: true });
    await tabTo(page, chip('Design'));
    await page.keyboard.press('ArrowRight');
    await expect(chip('Engineering')).toBeFocused();
    await page.keyboard.press('Space');
    await expect(page.getByText('2 selected')).toBeVisible();
  });

  test('a chip leaves and joins the group smoothly', async ({ page }) => {
    await openStory(page, 'data-choice-chip--in-toggle-group');
    await settle(page);
    const names = ['Design', 'Marketing', 'Sales'];
    const targets = Object.fromEntries(names.map((name) => [name, id(name)]));
    const toggle = page.getByRole('button', { name: 'Toggle Engineering' });
    for (const count of [4, 5]) {
      await smooth(page, targets, () => toggle.click());
      await expect(page.locator('[data-slot=choice-chip]')).toHaveCount(count);
    }
  });
});

test.describe('focus and targets', () => {
  test('the X shows focus on the whole tag, also under the pointer', async ({ page }) => {
    await openStory(page, 'data-tag--standalone');
    await tabTo(page, x(page, 'Standalone tag'));
    await expectFocusVisible(x(page, 'Standalone tag'), page.locator(id('tag')));
    await page.locator(id('tag')).hover();
    await settle(page);
    await expectNoAxeViolations(page);
  });

  for (const story of ['data-tag--states', 'data-person-tag--states']) {
    test(`every X of ${story} is a 24px target`, async ({ page }) => {
      await openStory(page, story);
      await expectTargetSize(page.locator('[data-slot=tag] button'));
    });
  }

  test('hovered tags keep their contrast in the dark', async ({ page }) => {
    await openStory(page, 'data-tag--examples', { theme: 'dark' });
    await page.getByText('Full time').hover();
    await expectNoAxeViolations(page);
  });
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('a removed tag only fades', async ({ page }) => {
    await openStory(page, 'data-tag--group');
    await settle(page);
    const recording = await recordMotion(page, {
      targets: { design: id('Design') },
      action: () => x(page, 'Design').click(),
    });
    await expectSmooth(recording, { reducedMotion: true });
  });

  test('a tag on its own only fades', async ({ page }) => {
    await openStory(page, 'data-tag--standalone');
    await settle(page);
    await smooth(page, { tag: id('tag') }, () => x(page, 'Standalone tag').click(), {
      reducedMotion: true,
    });
    await expect(page.locator(id('tag'))).toHaveCount(0);
  });

  test('a chip does not ease its size', async ({ page }) => {
    await openStory(page, 'data-choice-chip--filters');
    const chip = page.getByRole('button', { name: 'All' });
    await smooth(page, { chip: '[data-slot=choice-chip]' }, () => chip.click(), {
      reducedMotion: true,
    });
    await smooth(page, { chip: '[data-slot=choice-chip]' }, () => chip.click(), {
      reducedMotion: true,
    });
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('every chip label can be read', async ({ page }) => {
    await openStory(page, 'data-choice-chip--states');
    const chips = page.locator('[data-slot=choice-chip]');
    await expect(chips.first()).toBeVisible();
    // The same letters reversed take the same room: the picture stays the same
    // only if they cannot be seen, as under a backplate of their own colour.
    const reverse = (chip: Element) => {
      const label = chip.querySelector('.truncate')!;
      label.textContent = [...label.textContent!].reverse().join('');
    };
    for (const chip of await chips.all()) {
      await chip.hover();
      await settle(page);
      const before = await chip.screenshot();
      await chip.evaluate(reverse);
      const name = await chip.evaluate(
        (element) => `${element.parentElement!.dataset.matrix} ${element.ariaPressed}`,
      );
      expect.soft((await chip.screenshot()).equals(before), name).toBe(false);
    }
  });

  test('focus and selection stay visible', async ({ page }) => {
    await openStory(page, 'data-tag--standalone');
    await tabTo(page, x(page, 'Standalone tag'));
    await expectFocusVisible(x(page, 'Standalone tag'), page.locator(id('tag')));

    await openStory(page, 'data-choice-chip--filters');
    const chip = page.getByRole('button', { name: 'Design' });
    await tabTo(page, chip);
    await expectFocusVisible(chip);
    const selected = await chip.screenshot();
    await chip.press('Space');
    await settle(page);
    expect((await chip.screenshot()).equals(selected)).toBe(false);
  });
});

test.describe('right to left', () => {
  test('a removed tag goes smoothly', async ({ page }) => {
    await openStory(page, 'data-tag--group', { dir: 'rtl' });
    await settle(page);
    await smooth(page, groupTargets, () => x(page, 'Design').click());
    const { Design: _, ...left } = groupTargets as Record<string, string>;
    await smooth(page, left, () => x(page, 'Sales').click());
  });

  test('a tag on its own folds smoothly', async ({ page }) => {
    await openStory(page, 'data-tag--standalone', { dir: 'rtl' });
    await settle(page);
    await smooth(page, { tag: id('tag'), after: id('after') }, () =>
      x(page, 'Standalone tag').click(),
    );
  });
});

for (const [name, use] of [
  ['200% zoom', emulate.zoom200],
  ['320px', emulate.reflow],
] as const) {
  test.describe(name, () => {
    test.use(use);

    test('nothing scrolls sideways', async ({ page }) => {
      for (const story of [
        'data-tag--content',
        'data-tag--group',
        'data-tag--examples',
        'data-choice-chip--content',
        'data-choice-chip--filters',
        'data-person-tag--content',
        'data-person-tag--recipients',
      ]) {
        await openStory(page, story);
        await expectNoHorizontalScroll(page);
      }
    });
  });
}

test.describe('touch', () => {
  test.use(emulate.touch);

  test('a tap removes a tag and selects a chip', async ({ page }) => {
    await openStory(page, 'data-tag--group');
    await x(page, 'Design').tap();
    await expect(items(page)).toHaveCount(topics.length - 1);
    await openStory(page, 'data-choice-chip--filters');
    const chip = page.getByRole('button', { name: 'Sales' });
    await chip.tap();
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
  });
});

test.describe('dots of their own colour', () => {
  const dot = (tag: string) => `${id(tag)} [data-slot=label-dot]`;

  test('are painted in it, grey when disabled, and slide out and in', async ({ page }) => {
    await openStory(page, 'data-tag--custom-dot');
    await settle(page);
    await expect(page.locator(dot('Design'))).toHaveCSS('background-color', 'rgb(217, 70, 239)');
    await expect(page.locator(dot('Design'))).toHaveCSS('width', '6px');
    await expect(page.locator(dot('Design'))).toHaveCSS('height', '6px');
    const text = await page.locator(id('disabled')).evaluate((tag) => getComputedStyle(tag).color);
    await expect(page.locator(dot('disabled'))).toHaveCSS('background-color', text);
    for (const count of [0, 1]) {
      await smooth(
        page,
        { first: id('Design'), second: id('Backend'), slot: `${id('Design')} > [aria-hidden]` },
        () => page.getByRole('button', { name: 'Show colours' }).click(),
      );
      await expect(page.locator(dot('Design'))).toHaveCount(count);
    }
  });
});

test('a tag that nothing takes away is a plain label', async ({ page }) => {
  await openStory(page, 'data-tag--examples');
  const plain = page.locator('[data-slot=tag]', { hasText: 'Frontend' });
  await expect(plain).toBeVisible();
  await expect(plain.getByRole('button')).toHaveCount(0);
  // And it does not answer the pointer as a removable one does.
  const rest = await plain.evaluate((element) => getComputedStyle(element).backgroundColor);
  await plain.hover();
  await settle(page);
  await expect(plain).toHaveCSS('background-color', rest);
});
