import type { Page } from '@playwright/test';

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
} from '../../../test/browser';

const tooltip = '[data-slot=chart-tooltip]';
const bar = (category: string, series = 'revenue') => `[data-chart-bar="${category}|${series}"]`;
const chart = (page: Page, name = 'Revenue by month') => page.getByRole('slider', { name });

async function box(page: Page, selector: string) {
  return (await page.locator(selector).first().boundingBox())!;
}

/** Points at the middle of a category, without covering it with the pointer. */
async function hover(page: Page, category: string) {
  const column = await box(page, bar(category));
  await page.mouse.move(column.x + column.width / 2, column.y + column.height - 4);
}

async function playground(page: Page) {
  await openStory(page, 'data-barchart--playground');
  await settle(page);
}

test('columns are as in Figma, with the tooltip over the picked one', async ({ page }) => {
  await playground(page);
  await expect(page.locator('[data-chart-bar]')).toHaveCount(6);
  expect((await box(page, bar('Oct'))).width).toBeCloseTo(32, 0);
  await hover(page, 'Oct');
  await expect(page.locator(tooltip)).toHaveText('October$42,000');
  await settle(page);
  const column = await box(page, bar('Oct'));
  const bubble = await box(page, tooltip);
  expect(bubble.x + bubble.width / 2).toBeCloseTo(column.x + column.width / 2, 0);
  expect(column.y - (bubble.y + bubble.height)).toBeCloseTo(6, 0);
});

test('the tooltip opens, glides along and closes smoothly', async ({ page }) => {
  await playground(page);
  const targets = { tooltip };
  await expectSmooth(await recordMotion(page, { targets, action: () => hover(page, 'Jul') }));
  for (const category of ['Oct', 'Aug', 'Dec']) {
    await expectSmooth(await recordMotion(page, { targets, action: () => hover(page, category) }));
  }
  await expectSmooth(await recordMotion(page, { targets, action: () => page.mouse.move(2, 2) }));
  await expect(page.locator(tooltip)).toHaveCount(0);
  // Leaving and coming back halfway.
  await expectSmooth(
    await recordMotion(page, {
      targets,
      action: async () => {
        await hover(page, 'Jul');
        await page.waitForTimeout(60);
        await page.mouse.move(2, 2);
        await page.waitForTimeout(60);
        await hover(page, 'Jul');
      },
    }),
    { allowReturn: true, ignore: ['backward'] },
  );
});

test('a tooltip shown from the start opens in its place', async ({ page }) => {
  await page.addInitScript(() => {
    const glides: string[] = [];
    Object.assign(window, { glides });
    document.addEventListener('transitionrun', (event) => {
      const element = event.target as Element;
      if (event.propertyName === 'translate' && element.matches('.chart-tip')) {
        glides.push(element.textContent ?? '');
      }
    });
  });
  await openStory(page, 'data-barchart--variants');
  await page.locator(tooltip).first().waitFor();
  await settle(page);
  expect(await page.evaluate(() => (window as unknown as { glides: string[] }).glides)).toEqual([]);
});

test('is one Tab stop, and the arrows read the categories', async ({ page }) => {
  await playground(page);
  const plot = chart(page);
  await tabTo(page, plot);
  await expectFocusVisible(plot);
  await expect(plot).toHaveAttribute('aria-valuetext', 'July: $28,000');
  await expect(page.locator(tooltip)).toHaveText('July$28,000');
  await page.keyboard.press('ArrowRight');
  await expect(plot).toHaveAttribute('aria-valuetext', 'August: $34,000');
  await page.keyboard.press('End');
  await expect(page.locator(tooltip)).toHaveText('December$48,000');
  await page.keyboard.press('Home');
  await expect(plot).toHaveAttribute('aria-valuenow', '0');
  await page.keyboard.press('Escape');
  await expect(page.locator(tooltip)).toHaveCount(0);
  await expect(plot).toBeFocused();
});

test('Escape closes a tooltip that the pointer opened', async ({ page }) => {
  await playground(page);
  await hover(page, 'Oct');
  await expect(page.locator(tooltip)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator(tooltip)).toHaveCount(0);
});

test.describe('data that changes', () => {
  const press = (page: Page, name: string) => () =>
    page.getByRole('button', { name, exact: true }).click();
  async function open(page: Page) {
    await openStory(page, 'data-barchart--changing-data');
    await settle(page);
  }

  test('columns grow, move, join and leave smoothly', async ({ page }) => {
    await open(page);
    const plot = '[data-slot=chart-plot]';
    const steps = [
      // The values change.
      ['Values', { first: bar('Jan', 'now'), fourth: bar('Apr', 'now'), plot }],
      // Three months join, and the others make room; then they leave.
      [
        'Months',
        { first: bar('Jan', 'now'), fourth: bar('Apr', 'now'), joining: bar('Jun', 'now') },
      ],
      [
        'Months',
        { first: bar('Jan', 'now'), fourth: bar('Apr', 'now'), leaving: bar('Jun', 'now') },
      ],
      // A second series joins with its legend, and leaves.
      ['Series', { first: bar('Jan', 'now'), joining: bar('Feb', 'before'), plot }],
      ['Series', { first: bar('Jan', 'now'), leaving: bar('Feb', 'before'), plot }],
    ] as const;
    for (const [name, targets] of steps) {
      await expectSmooth(await recordMotion(page, { targets, action: press(page, name) }));
    }
  });

  test('clearing and filling again, with its empty text', async ({ page }) => {
    await open(page);
    const empty = { first: bar('Jan', 'now'), empty: '[data-slot=chart-plot] .motion-fade.flex' };
    await expectSmooth(await recordMotion(page, { targets: empty, action: press(page, 'Clear') }));
    await expect(page.getByText('No data')).toBeVisible();
    await expect(page.locator('[data-chart-bar]')).toHaveCount(0);
    await expectSmooth(await recordMotion(page, { targets: empty, action: press(page, 'Clear') }));
    await expect(page.locator('[data-chart-bar]')).toHaveCount(4);
  });

  test('turns bars on their side with a cross-fade', async ({ page }) => {
    await open(page);
    for (const [from, to] of [
      ['vertical', 'horizontal'],
      ['horizontal', 'vertical'],
    ]) {
      await expectSmooth(
        await recordMotion(page, {
          targets: {
            plot: '[data-slot=chart-plot]',
            old: `[data-chart-layer=${from}]`,
            new: `[data-chart-layer=${to}]`,
          },
          action: press(page, 'Orientation'),
        }),
      );
    }
  });

  test('changes its mind halfway', async ({ page }) => {
    await open(page);
    await expectSmooth(
      await recordMotion(page, {
        targets: { fourth: bar('Apr', 'now'), joining: bar('Jun', 'now') },
        // Turned back by what is on screen, not by the clock: the recorder runs its own.
        action: async () => {
          const reach = (above: boolean, height: number) =>
            page.waitForFunction(
              ([selector, above, height]) => {
                const now = document.querySelector(selector)?.getBoundingClientRect().height ?? 0;
                return above ? now > height : now < height;
              },
              [bar('Jun', 'now'), above, height] as const,
            );
          await press(page, 'Months')();
          await reach(true, 40);
          await press(page, 'Months')();
          await reach(false, 30);
          await press(page, 'Months')();
        },
      }),
      { allowReturn: true, ignore: ['backward', 'overshoot', 'jitter'] },
    );
  });
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('nothing grows or slides, the fades stay', async ({ page }) => {
    await openStory(page, 'data-barchart--changing-data');
    await settle(page);
    const press = (name: string) => () => page.getByRole('button', { name, exact: true }).click();
    const targets = { joining: bar('Jun', 'now') };
    for (const name of ['Months', 'Months']) {
      await expectSmooth(await recordMotion(page, { targets, action: press(name) }), {
        reducedMotion: true,
      });
    }
  });

  test('the tooltip fades in place', async ({ page }) => {
    await playground(page);
    await hover(page, 'Jul');
    await settle(page);
    await expectSmooth(
      await recordMotion(page, { targets: { tooltip }, action: () => hover(page, 'Oct') }),
      // It is where it belongs at once: that is no motion.
      { reducedMotion: true, ignore: ['moved', 'jump'] },
    );
    await expectSmooth(
      await recordMotion(page, { targets: { tooltip }, action: () => page.mouse.move(2, 2) }),
      { reducedMotion: true },
    );
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('the columns, the tooltip and focus stay visible', async ({ page }) => {
    await playground(page);
    const fill = (selector: string) =>
      page.locator(selector).evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(await fill(bar('Oct'))).not.toBe(await fill('body'));
    await tabTo(page, chart(page));
    await expectFocusVisible(chart(page));
    await expect(page.locator(tooltip)).toHaveCSS('border-top-style', 'solid');
  });
});

test.describe('right to left', () => {
  test('the first column is on the right and the arrows turn round', async ({ page }) => {
    await openStory(page, 'data-barchart--playground', { dir: 'rtl' });
    await settle(page);
    expect((await box(page, bar('Jul'))).x).toBeGreaterThan((await box(page, bar('Dec'))).x);
    const plot = chart(page);
    await tabTo(page, plot);
    await page.keyboard.press('ArrowLeft');
    await expect(plot).toHaveAttribute('aria-valuetext', 'August: $34,000');
    await hover(page, 'Oct');
    await expect(page.locator(tooltip)).toHaveText('October$42,000');
    await settle(page);
    const column = await box(page, bar('Oct'));
    const bubble = await box(page, tooltip);
    expect(bubble.x + bubble.width / 2).toBeCloseTo(column.x + column.width / 2, 0);
  });
});

test.describe('200% zoom', () => {
  test.use(emulate.zoom200);
  test('fits', async ({ page }) => {
    await openStory(page, 'data-barchart--variants');
    await expectNoHorizontalScroll(page);
  });
});

test.describe('320px', () => {
  test.use(emulate.reflow);
  for (const story of ['variants', 'many-categories']) {
    test(`${story} fits`, async ({ page }) => {
      await openStory(page, `data-barchart--${story}`);
      await expectNoHorizontalScroll(page);
    });
  }
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('a tap shows a category and a tap outside puts it away', async ({ page }) => {
    await playground(page);
    const column = await box(page, bar('Sep'));
    await page.touchscreen.tap(column.x + column.width / 2, column.y + column.height / 2);
    await expect(page.locator(tooltip)).toHaveText('September$31,000');
    await page.touchscreen.tap(5, 5);
    await expect(page.locator(tooltip)).toHaveCount(0);
  });
});

test('dark, with a tooltip, is accessible', async ({ page }) => {
  await openStory(page, 'data-barchart--variants', { theme: 'dark' });
  await chart(page, 'Grouped columns').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator(tooltip).nth(1)).toBeVisible();
  await settle(page);
  await expectNoAxeViolations(page);
});

test.describe('picking a series', () => {
  async function open(page: Page, options?: Parameters<typeof openStory>[2]) {
    await openStory(page, 'data-barchart--selectable', options);
    await settle(page);
  }
  const stacked = (page: Page) => chart(page, 'Stacked columns');
  const inStack = (series: string) => `[data-chart-layer=vertical] ${bar('Sep', series)}`;
  const said = (page: Page) => page.getByTestId('picked');

  test('a click picks the segment under the pointer, and the others fade', async ({ page }) => {
    await open(page);
    const segment = page.locator(inStack('mobile'));
    const other = inStack('desktop');
    await expectSmooth(
      await recordMotion(page, { targets: { other }, action: () => segment.hover() }),
      { properties: ['opacity'] },
    );
    await expect(page.locator(other)).toHaveCSS('opacity', '0.4');
    await segment.click();
    await expect(said(page)).toHaveText('Picked: Mobile in Sep');
    await expectSmooth(
      await recordMotion(page, { targets: { other }, action: () => page.mouse.move(2, 2) }),
      { properties: ['opacity'] },
    );
    await expect(page.locator(other)).toHaveCSS('opacity', '1');
  });

  test('the tooltip stands beside a stack, clear of its segments', async ({ page }) => {
    await open(page);
    await page.locator(inStack('mobile')).hover();
    await settle(page);
    const column = await box(page, inStack('mobile'));
    const bubble = await box(page, `${tooltip} >> nth=0`);
    const clear = bubble.x >= column.x + column.width - 1 || bubble.x + bubble.width <= column.x + 1;
    expect(clear).toBe(true);
  });

  test('the arrows pick a segment, in the dark too', async ({ page }) => {
    await open(page, { theme: 'dark' });
    const plot = stacked(page);
    await tabTo(page, plot);
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await expect(plot).toHaveAttribute('aria-valuetext', 'September: Mobile 31');
    await page.keyboard.press('Enter');
    await expect(said(page)).toHaveText('Picked: Mobile in Sep');
    await settle(page);
    await expectNoAxeViolations(page);
  });

  test('a tap picks a bar, and it shows in forced colours', async ({ page, browserName }) => {
    await open(page, browserName === 'webkit' ? {} : { forcedColors: true });
    const segment = page.locator(inStack('tablet'));
    await segment.click();
    await expect(said(page)).toHaveText('Picked: Tablet in Sep');
    if (browserName !== 'webkit') await expect(segment).toHaveCSS('outline-style', 'solid');
  });
});

test.describe('filling a card', () => {
  /** How far the plot's and the chart's bottom are from the inside of the card. */
  const gaps = (page: Page, name: string) =>
    page.getByRole('slider', { name }).evaluate((plot) => {
      const chart = plot.closest('[data-slot=chart]')!;
      const card = chart.parentElement!;
      const inner =
        card.getBoundingClientRect().bottom - parseFloat(getComputedStyle(card).paddingBottom);
      return {
        plot: inner - plot.getBoundingClientRect().bottom,
        chart: inner - chart.getBoundingClientRect().bottom,
        height: plot.getBoundingClientRect().height,
      };
    });

  /** Where the drawing is: every bar and the plot around it. */
  const drawing = (page: Page) =>
    page.evaluate(() =>
      [...document.querySelectorAll('[data-chart-bar], [data-slot=chart-plot]')].map((element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return [x, y, width, height].map(Math.round).join(' ');
      }),
    );

  test('takes the height that is left and follows it at once', async ({ page }) => {
    await openStory(page, 'data-barchart--filling-a-card');
    await settle(page);
    for (const name of ['Columns', 'Bars']) {
      const tall = await gaps(page, name);
      expect(tall.plot).toBeCloseTo(0, 0);
      expect(tall.chart).toBeCloseTo(0, 0);
      expect(tall.height).toBeGreaterThan(320);
    }
    // Two frames after the cards get lower, the drawing is where it stays:
    // nothing eases after them.
    const early = await page.evaluate(async () => {
      const button = [...document.querySelectorAll('button')].find(
        (each) => each.textContent === 'Height',
      )!;
      button.click();
      const frame = () => new Promise((done) => requestAnimationFrame(done));
      await frame();
      await frame();
      return [...document.querySelectorAll('[data-chart-bar], [data-slot=chart-plot]')].map(
        (element) => {
          const { x, y, width, height } = element.getBoundingClientRect();
          return [x, y, width, height].map(Math.round).join(' ');
        },
      );
    });
    await page.waitForTimeout(400);
    await settle(page);
    expect(await drawing(page)).toEqual(early);
    for (const name of ['Columns', 'Bars']) {
      const short = await gaps(page, name);
      expect(short.plot).toBeCloseTo(0, 0);
      expect(short.height).toBeLessThan(260);
    }
  });

  test('gives room to the legend smoothly', async ({ page }) => {
    await openStory(page, 'data-barchart--filling-a-card');
    await settle(page);
    const targets = {
      plot: '[data-slot=chart-plot][aria-label=Columns]',
      bar: '[data-chart-bar="Sep|desktop"]',
      legend: '.chart-reveal',
    };
    const series = page.getByRole('button', { name: 'Series' });
    await expectSmooth(await recordMotion(page, { targets, action: () => series.click() }));
    expect((await gaps(page, 'Columns')).plot).toBeCloseTo(0, 0);
    await settle(page);
    await expectSmooth(await recordMotion(page, { targets, action: () => series.click() }));
    expect((await gaps(page, 'Columns')).plot).toBeCloseTo(0, 0);
  });
});
