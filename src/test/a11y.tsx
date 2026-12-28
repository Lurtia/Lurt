// axe in Vitest. jsdom has no layout or colours, so contrast, target size and
// anything else visual is checked in the browser: browser/a11y.ts.
import { composeStories, setProjectAnnotations } from '@storybook/react-vite';
import { act, cleanup, render } from '@testing-library/react';
import axe from 'axe-core';
import { expect } from 'vitest';

import preview from '../../.storybook/preview';

export interface A11yOptions {
  /** Turn off a rule that does not apply. Say why where you call this. */
  disableRules?: string[];
}

// Needs layout (contrast), or is about whole documents.
const offInJsdom = [
  'color-contrast',
  'region',
  'landmark-one-main',
  'landmark-unique',
  'page-has-heading-one',
];

async function violationsOf(context: Element, { disableRules = [] }: A11yOptions = {}) {
  const rules = Object.fromEntries(
    [...offInJsdom, ...disableRules].map((id) => [id, { enabled: false }]),
  );
  const { violations } = await axe.run(
    { include: context, exclude: '[data-base-ui-focus-guard]' },
    { rules, resultTypes: ['violations'] },
  );
  return violations.flatMap((violation) =>
    violation.nodes.map(
      (node) =>
        `${violation.id}: ${node.target.join(' ')} ${(node.any[0] ?? node.all[0] ?? node.none[0])?.message ?? violation.help}`,
    ),
  );
}

/**
 * Checks what is rendered. The default, `document.body`, includes popups, which
 * are portalled out of the render container.
 */
export async function expectNoA11yViolations(
  context: Element = document.body,
  options?: A11yOptions,
) {
  const violations = await violationsOf(context, options);
  expect(violations, violations.join('\n')).toEqual([]);
}

export interface StoriesOptions extends A11yOptions {
  /** Export names to leave out. */
  skip?: string[];
}

/**
 * Renders every story of a module as Storybook would and checks each one.
 *
 *     import * as stories from './button.stories';
 *     it('has accessible stories', () => expectStoriesAccessible(stories));
 */
export async function expectStoriesAccessible(
  stories: Record<string, unknown>,
  { skip = [], ...options }: StoriesOptions = {},
) {
  setProjectAnnotations(preview);
  const composed = composeStories(stories as Parameters<typeof composeStories>[0]);
  const failures: string[] = [];
  for (const [name, story] of Object.entries(composed)) {
    if (skip.includes(name)) continue;
    const Story = story as React.ComponentType;
    render(<Story />);
    // Let what mounts in an effect (portals, popups) arrive.
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    failures.push(...(await violationsOf(document.body, options)).map((line) => `${name}: ${line}`));
    cleanup();
  }
  expect(failures, failures.join('\n')).toEqual([]);
}
