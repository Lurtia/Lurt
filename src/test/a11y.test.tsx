import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from './a11y';

describe('expectNoA11yViolations', () => {
  it('accepts a named control', async () => {
    render(<button type="button">Save</button>);
    await expectNoA11yViolations();
  });

  it('names what is wrong', async () => {
    render(<button type="button" />);
    await expect(expectNoA11yViolations()).rejects.toThrow('button-name');
  });

});

describe('expectStoriesAccessible', () => {
  const stories = {
    default: { title: 'Test/Buttons' },
    Named: { render: () => <button type="button">Save</button> },
    Nameless: { render: () => <button type="button" /> },
  };

  it('renders every story and names the broken one', async () => {
    await expect(expectStoriesAccessible(stories)).rejects.toThrow('Nameless: button-name');
    await expectStoriesAccessible(stories, { skip: ['Nameless'] });
  });
});
