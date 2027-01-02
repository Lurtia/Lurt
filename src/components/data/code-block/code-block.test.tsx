import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { expectStoriesAccessible } from '../../../test/a11y';
import { CodeBlock } from './code-block';
import * as stories from './code-block.stories';

const tabs = [
  { value: 'pnpm', label: 'pnpm', code: 'pnpm add lurt' },
  { value: 'npm', label: 'npm', code: 'npm install lurt' },
];

const block = () => screen.getByTestId('block');

// The clipboard of userEvent outlives a test, and so would a spy on it.
afterEach(() => vi.restoreAllMocks());

describe('CodeBlock', () => {
  it('names the language when there is no title', () => {
    render(<CodeBlock data-testid="block" language="css" code="a {}" />);
    expect(block()).toHaveTextContent('css');
    expect(block()).toHaveAttribute('data-code-block', 'file');
  });

  it('numbers the lines of a file, not counting a last newline', () => {
    render(<CodeBlock data-testid="block" code={'a\nb\n'} />);
    expect(block().querySelector('[aria-hidden].w-7')).toHaveTextContent(/^1 2$/);
  });

  it('has no line numbers as a command, and is colored as a shell', () => {
    render(<CodeBlock data-testid="block" variant="command" code="pnpm build" />);
    expect(block().querySelector('.w-7')).not.toBeInTheDocument();
    expect(block().querySelector('[data-token=keyword]')).toHaveTextContent('pnpm');
  });

  it('keeps the code as text', () => {
    render(<CodeBlock data-testid="block" language="html" code="<img src=x onerror=alert(1)>" />);
    expect(block().querySelector('img')).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Code' })).toHaveTextContent(
      '<img src=x onerror=alert(1)>',
    );
  });

  it('copies the code, says so and then takes the word back', async () => {
    const user = userEvent.setup();
    const onCopy = vi.fn();
    render(<CodeBlock code="const a = 1;" onCopy={onCopy} />);
    await user.click(screen.getByRole('button', { name: 'Copy code' }));
    expect(await navigator.clipboard.readText()).toBe('const a = 1;');
    expect(onCopy).toHaveBeenCalledWith('const a = 1;');
    expect(screen.getByRole('status')).toHaveTextContent('Copied');
    await waitFor(() => expect(screen.getByRole('status')).toBeEmptyDOMElement(), {
      timeout: 4000,
    });
  });

  it('says when the browser refuses', async () => {
    const user = userEvent.setup();
    const onCopy = vi.fn();
    render(<CodeBlock code="a" onCopy={onCopy} />);
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('no'));
    await user.click(screen.getByRole('button', { name: 'Copy code' }));
    expect(screen.getByRole('status')).toHaveTextContent('Could not copy');
    expect(onCopy).not.toHaveBeenCalled();
  });

  it('says why the tab changed, and stays where that is cancelled', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn((_value: string, details: { cancel: () => void }) =>
      details.cancel(),
    );
    render(<CodeBlock tabs={tabs} onValueChange={onValueChange} />);
    await user.click(screen.getByRole('tab', { name: 'npm' }));
    expect(onValueChange).toHaveBeenCalledWith(
      'npm',
      expect.objectContaining({ reason: 'none' }),
    );
    expect(screen.getByRole('group', { name: 'Code' })).toHaveTextContent('pnpm add lurt');
  });

  it('switches between tabs and copies the open one', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onCopy = vi.fn();
    render(<CodeBlock tabs={tabs} onValueChange={onValueChange} onCopy={onCopy} />);
    expect(screen.getByRole('tablist', { name: 'Variants' })).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'npm' }));
    expect(onValueChange).toHaveBeenCalledWith('npm', expect.anything());
    expect(screen.getByRole('group', { name: 'Code' })).toHaveTextContent('npm install lurt');
    await user.click(screen.getByRole('button', { name: 'Copy code' }));
    expect(onCopy).toHaveBeenCalledWith('npm install lurt');
  });

  it('can be without the copy button', () => {
    render(<CodeBlock code="a" copyable={false} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('has accessible stories', () => expectStoriesAccessible(stories), 20_000);
});
