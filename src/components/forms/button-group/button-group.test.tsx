import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectStoriesAccessible } from '../../../test/a11y';
import { Button } from '../button/button';
import { IconButton } from '../button/icon-button';
import { ButtonGroup } from './button-group';
import * as stories from './button-group.stories';

// The group holds no state of its own, so there is no controlled and
// uncontrolled pair to test.

const actions = ['Copy', 'Duplicate', 'Archive'];

function Removable({ initial = actions }: { initial?: string[] }) {
  const [left, setLeft] = useState(initial);
  return (
    <ButtonGroup aria-label="File">
      {left.map((action) => (
        <Button key={action} onClick={() => setLeft(left.filter((other) => other !== action))}>
          {action}
        </Button>
      ))}
    </ButtonGroup>
  );
}

describe('ButtonGroup', () => {
  it('is a named group of buttons, each a stop of Tab', async () => {
    render(
      <ButtonGroup aria-label="File">
        <Button>Copy</Button>
        <Button>Archive</Button>
      </ButtonGroup>,
    );
    expect(screen.getByRole('group', { name: 'File' })).toHaveAttribute(
      'data-orientation',
      'horizontal',
    );
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Copy' })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Archive' })).toHaveFocus();
  });

  it('takes another role', () => {
    render(<ButtonGroup role="toolbar" aria-label="File" />);
    expect(screen.getByRole('toolbar', { name: 'File' })).toBeInTheDocument();
  });

  it('gives its variant and size to the buttons in it', () => {
    render(
      <ButtonGroup variant="soft" size="lg">
        <Button>Copy</Button>
        <IconButton aria-label="Add">+</IconButton>
      </ButtonGroup>,
    );
    expect(screen.getByRole('button', { name: 'Copy' })).toHaveClass('bg-accent-soft', 'min-h-12');
    expect(screen.getByRole('button', { name: 'Add' })).toHaveClass('bg-accent-soft', 'size-12');
    expect(screen.getByRole('group')).toHaveAttribute('data-size', 'lg');
  });

  it('lets a button keep its own', () => {
    render(
      <ButtonGroup variant="secondary" size="md">
        <Button variant="danger" size="lg">
          Delete
        </Button>
      </ButtonGroup>,
    );
    expect(screen.getByRole('button')).toHaveClass('bg-danger', 'min-h-12');
  });

  it('defaults to primary SM, and leaves a button outside as it was', () => {
    render(
      <>
        <ButtonGroup>
          <Button>In</Button>
        </ButtonGroup>
        <Button>Out</Button>
      </>,
    );
    expect(screen.getByRole('button', { name: 'In' })).toHaveClass(
      'bg-accent',
      'min-h-8',
      'shrink',
    );
    expect(screen.getByRole('button', { name: 'Out' })).toHaveClass('shrink-0');
  });

  it('disables every button', async () => {
    const onClick = vi.fn();
    render(
      <ButtonGroup disabled>
        <Button onClick={onClick}>Copy</Button>
        <IconButton aria-label="Add" onClick={onClick}>
          +
        </IconButton>
      </ButtonGroup>,
    );
    for (const button of screen.getAllByRole('button')) {
      expect(button).toBeDisabled();
      await userEvent.click(button);
    }
    expect(onClick).not.toHaveBeenCalled();
  });

  it('forwards the ref and the rest to the element', () => {
    const ref = createRef<HTMLDivElement>();
    const onClick = vi.fn();
    render(
      <ButtonGroup
        ref={ref}
        id="file"
        className="w-40"
        style={{ marginTop: 4 }}
        data-testid="group"
        aria-describedby="help"
        onClick={onClick}
        orientation="vertical"
      >
        <Button>Copy</Button>
      </ButtonGroup>,
    );
    const group = screen.getByTestId('group');
    expect(ref.current).toBe(group);
    expect(group).toHaveAttribute('id', 'file');
    expect(group).toHaveAttribute('aria-describedby', 'help');
    expect(group).toHaveClass('w-40', 'button-group', 'flex-col');
    expect(group).toHaveStyle({ marginTop: '4px' });
    act(() => screen.getByRole('button').click());
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('runs the cleanup of a callback ref', () => {
    const cleanup = vi.fn();
    const ref = vi.fn(() => cleanup);
    const view = render(<ButtonGroup ref={ref} />);
    expect(ref).toHaveBeenCalledOnce();
    view.unmount();
    expect(cleanup).toHaveBeenCalledOnce();
  });

  it.each([false, true])('hands on the focus of a button that goes, strict: %s', async (strict) => {
    const Wrapper = strict ? StrictMode : 'div';
    render(
      <Wrapper>
        <Removable />
      </Wrapper>,
    );
    const button = (name: string) => screen.getByRole('button', { name });
    button('Duplicate').focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(button('Archive')).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(button('Copy')).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('leaves the focus alone when another button goes', async () => {
    const view = render(<Removable />);
    screen.getByRole('button', { name: 'Copy' }).focus();
    act(() => screen.getByRole('button', { name: 'Archive' }).click());
    await act(async () => {});
    expect(screen.getByRole('button', { name: 'Copy' })).toHaveFocus();
    view.unmount();
  });

  it('does not take back the focus the user moved away', async () => {
    render(<Removable />);
    const duplicate = screen.getByRole('button', { name: 'Duplicate' });
    duplicate.focus();
    await act(async () => duplicate.blur());
    await act(async () => duplicate.click());
    expect(document.body).toHaveFocus();
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));
});
