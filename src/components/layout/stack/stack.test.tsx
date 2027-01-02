import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectStoriesAccessible } from '../../../test/a11y';
import { Stack } from './stack';
import * as stories from './stack.stories';

// jsdom has no layout, so where the items land is in stack.e2e.ts. A stack
// holds no state, takes no focus and has no role of its own.

const stack = () => screen.getByTestId('stack');

describe('Stack', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is a vertical column with a gap of 4 by default', () => {
    render(<Stack data-testid="stack" />);
    expect(stack().tagName).toBe('DIV');
    expect(stack()).toHaveClass('flex', 'flex-col', 'gap-1', 'items-stretch', 'justify-start');
    expect(stack()).not.toHaveClass('flex-wrap');
    expect(stack()).not.toHaveAttribute('role');
  });

  it('wraps a row unless told not to, and hugs the top of it', () => {
    const { rerender } = render(<Stack data-testid="stack" orientation="horizontal" />);
    expect(stack()).toHaveClass('flex-wrap', 'items-start');
    expect(stack()).not.toHaveClass('flex-col');
    rerender(<Stack data-testid="stack" orientation="horizontal" wrap={false} />);
    expect(stack()).not.toHaveClass('flex-wrap');
  });

  it.each([
    [4, 'gap-1'],
    [8, 'gap-2'],
    [12, 'gap-3'],
    [16, 'gap-4'],
    [24, 'gap-6'],
    [32, 'gap-8'],
  ] as const)('spaces its items %ipx apart', (gap, name) => {
    render(<Stack data-testid="stack" gap={gap} />);
    expect(stack()).toHaveClass(name);
  });

  it('aligns and justifies', () => {
    render(<Stack data-testid="stack" align="end" justify="between" />);
    expect(stack()).toHaveClass('items-end', 'justify-between');
  });

  it('takes the meaning of its content with render', () => {
    render(
      <Stack render={<ul />} aria-label="Files">
        <li>One</li>
        <li>Two</li>
      </Stack>,
    );
    expect(screen.getByRole('list', { name: 'Files' })).toHaveClass('flex', 'flex-col');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('forwards the ref and every prop, and lets the caller’s classes win', async () => {
    const ref = createRef<HTMLDivElement>();
    const onClick = vi.fn();
    render(
      <Stack
        ref={ref}
        data-testid="stack"
        id="files"
        aria-describedby="hint"
        style={{ color: 'red' }}
        className="flex-row gap-10"
        onClick={onClick}
      />,
    );
    expect(ref.current).toBe(stack());
    expect(stack()).toHaveAttribute('id', 'files');
    expect(stack()).toHaveAttribute('aria-describedby', 'hint');
    expect(stack().style.color).toBe('red');
    expect(stack()).toHaveClass('flex-row', 'gap-10');
    expect(stack()).not.toHaveClass('flex-col', 'gap-1');
    await userEvent.click(stack());
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('keeps the order of its items for the keyboard, empty ones and all', async () => {
    render(
      <Stack orientation="horizontal">
        <button>First</button>
        {null}
        {false}
        <button>Second</button>
      </Stack>,
    );
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Second' })).toHaveFocus();
  });
});
