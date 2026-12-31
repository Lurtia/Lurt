// The 44px target of small controls on a touch screen (touch.css). Hit tested,
// not measured: the area is a pseudo-element, and an ancestor may clip it.
import type { Locator, Page } from '@playwright/test';

import { emulate, expect, openStory, settle, test } from '../test/browser';

type Side = 'above' | 'below' | 'left' | 'right';

/** Just inside half of 44px, from the centre of the control. */
const reach = 21;
const offsets: Record<Side, [x: number, y: number]> = {
  above: [0, -reach],
  below: [0, reach],
  left: [-reach, 0],
  right: [reach, 0],
};

/** The sides on which a touch 21px from the centre lands on the control. */
const reached = (control: Locator, sides: Side[]) =>
  control.evaluate(
    (node, points) => {
      node.scrollIntoView({ block: 'center' });
      const box = node.getBoundingClientRect();
      return points
        .filter(([, [x, y]]) => {
          const hit = document.elementFromPoint(
            box.x + box.width / 2 + x,
            box.y + box.height / 2 + y,
          );
          return node.contains(hit);
        })
        .map(([side]) => side);
    },
    sides.map((side) => [side, offsets[side]] as const),
  );

const all: Side[] = ['above', 'below', 'left', 'right'];
const vertical: Side[] = ['above', 'below'];

const controls: [
  name: string,
  story: string,
  args: Record<string, string>,
  target: (page: Page) => Locator,
  sides: Side[],
][] = [
  ['icon button', 'forms-iconbutton--playground', { size: '2xs' }, button, all],
  ['button', 'forms-button--playground', { size: '2xs' }, button, vertical],
  [
    'checkbox',
    'forms-checkbox--playground',
    {},
    (page) => page.getByRole('checkbox'),
    // Its label is on the right.
    ['above', 'below', 'left'],
  ],
  ['switch', 'forms-switch--playground', {}, (page) => page.getByRole('switch'), vertical],
  [
    'swatch',
    'forms-swatchpicker--playground',
    {},
    (page) => page.getByRole('radio', { name: 'Violet' }),
    all,
  ],
  [
    'clock of a time field',
    'forms-timepicker--field-playground',
    {},
    (page) => page.getByRole('button', { name: 'Choose time' }),
    all,
  ],
  [
    'calendar button of a date field',
    'forms-datepicker--playground',
    {},
    (page) => page.getByRole('button', { name: 'Choose date' }),
    all,
  ],
  [
    'filter remove',
    'data-filterbar--active',
    {},
    (page) => page.getByRole('button', { name: /^Remove/ }).first(),
    vertical,
  ],
  [
    'tag remove',
    'data-tag--playground',
    { removable: 'true' },
    (page) => page.getByRole('button', { name: /^Remove/ }),
    // The tag's own edge is nearer than that at the end.
    vertical,
  ],
  [
    'reaction',
    'data-reactions--playground',
    {},
    (page) => page.locator('[data-slot=reaction]').first(),
    vertical,
  ],
  [
    'sortable handle',
    'data-sortablelist--playground',
    {},
    (page) => page.locator('[data-sortable-handle]').first(),
    ['above', 'left', 'right'],
  ],
  [
    'sidebar action',
    'navigation-sidebar--compact-with-actions',
    {},
    (page) => page.getByRole('button', { name: /options|add|new/i }).first(),
    vertical,
  ],
  [
    'resize handle',
    'layout-resizehandle--playground',
    {},
    (page) => page.getByRole('separator'),
    ['left', 'right'],
  ],
  [
    'slider thumb',
    'forms-slider--playground',
    {},
    // The focus is on the input inside the thumb.
    (page) => page.getByRole('slider').locator('..'),
    all,
  ],
  ['tab', 'navigation-tabs--playground', {}, (page) => page.getByRole('tab').first(), vertical],
  [
    'segment',
    'navigation-segmentedcontrol--playground',
    {},
    (page) => page.getByRole('radio').first(),
    vertical,
  ],
  [
    'page number',
    'navigation-pagination--playground',
    {},
    (page) => page.locator('[aria-current=page]'),
    vertical,
  ],
  [
    'sort button',
    'data-table--members',
    {},
    (page) => page.getByRole('columnheader').getByRole('button').first(),
    vertical,
  ],
];

function button(page: Page) {
  return page.locator('#storybook-root button').first();
}

test.describe('touch targets', () => {
  test.describe('on a touch screen', () => {
    test.use(emulate.touch);

    for (const [name, story, args, target, sides] of controls) {
      test(`${name} is reached 21px from its centre`, async ({ page }) => {
        await openStory(page, story, { args });
        await settle(page);
        expect(await reached(target(page), sides)).toEqual(sides);
      });
    }

    test('a field is 44px tall', async ({ page }) => {
      await openStory(page, 'forms-textfield--playground', { args: { size: 'sm' } });
      const box = await page.getByRole('textbox').locator('..').boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
    });
  });

  test('with a mouse the target stays the size of the control', async ({ page }) => {
    await openStory(page, 'forms-iconbutton--playground', { args: { size: '2xs' } });
    expect(await reached(button(page), all)).toEqual([]);
  });
});
