import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { MenuItem } from '../../overlays/menu';
import { Button } from '../button/button';
import { SplitButton, type SplitButtonProps } from './split-button';
import * as stories from './split-button.stories';

function Publish(props: Partial<SplitButtonProps>) {
  return (
    <SplitButton menu={<MenuItem>Schedule</MenuItem>} {...props}>
      {props.children ?? 'Publish'}
    </SplitButton>
  );
}

const nextFrame = () => act(() => new Promise((resolve) => setTimeout(resolve, 50)));
const main = () => screen.getByRole('button', { name: 'Publish' });
const more = () => screen.getByRole('button', { name: 'More options' });
// An open menu hides the page around it from the accessibility tree.
const hiddenMore = () => screen.getByRole('button', { name: 'More options', hidden: true });

describe('SplitButton', () => {
  it('is a group of the action and a menu button', () => {
    render(<Publish />);
    expect(screen.getByRole('group')).toContainElement(main());
    expect(screen.getByRole('group')).toContainElement(more());
    expect(more()).toHaveAttribute('aria-haspopup', 'menu');
    expect(more()).toHaveAttribute('aria-expanded', 'false');
  });

  it('names its group through groupProps, and leaves the buttons their names', async () => {
    const ref = createRef<HTMLDivElement>();
    const { rerender } = render(
      <Publish groupProps={{ 'aria-label': 'Publishing', ref }} className="mine" />,
    );
    const group = screen.getByRole('group', { name: 'Publishing' });
    expect(ref.current).toBe(group);
    expect(group).toHaveClass('button-group', 'mine');
    expect(main()).not.toHaveAttribute('aria-label');
    expect(more()).toBeVisible();
    await expectNoA11yViolations();

    rerender(
      <>
        <h2 id="heading">Report</h2>
        <Publish groupProps={{ 'aria-labelledby': 'heading' }} />
      </>,
    );
    expect(screen.getByRole('group', { name: 'Report' })).toContainElement(main());
  });

  it('runs the action without opening the menu', async () => {
    const onClick = vi.fn();
    render(<Publish onClick={onClick} />);
    await userEvent.click(main());
    expect(onClick).toHaveBeenCalledOnce();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('opens and closes the menu with the keyboard and returns the focus', async () => {
    const onClick = vi.fn();
    render(<Publish onClick={onClick} />);
    await userEvent.tab();
    await userEvent.tab();
    expect(more()).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    const menu = await screen.findByRole('menu', { name: 'More options' });
    expect(hiddenMore()).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(menu).not.toBeInTheDocument());
    expect(more()).toHaveFocus();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('is accessible when open', async () => {
    render(<Publish defaultOpen menuLabel="More publishing options" />);
    await screen.findByRole('menu', { name: 'More publishing options' });
    await expectNoA11yViolations();
  });

  it('can be controlled', async () => {
    const onOpenChange = vi.fn();
    function Controlled() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Button onClick={() => setOpen(true)}>Outside</Button>
          <Publish
            open={open}
            onOpenChange={(next, details) => {
              onOpenChange(next, details);
              setOpen(next);
            }}
          />
        </>
      );
    }
    render(<Controlled />);
    await userEvent.click(screen.getByRole('button', { name: 'Outside' }));
    await screen.findByRole('menu');
    await userEvent.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
    await userEvent.click(more());
    await waitFor(() => expect(onOpenChange).toHaveBeenLastCalledWith(true, expect.anything()));
  });

  it('stays closed when the parent refuses', async () => {
    const onOpenChange = vi.fn();
    render(<Publish open={false} onOpenChange={onOpenChange} />);
    await userEvent.click(more());
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything()));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('does not open the menu while the action runs, and keeps its focus', async () => {
    const onOpenChange = vi.fn();
    render(<Publish loading onOpenChange={onOpenChange} />);
    expect(main()).toHaveAttribute('aria-busy', 'true');
    expect(more()).toHaveAttribute('aria-disabled', 'true');
    expect(more()).toHaveAttribute('data-loading');
    expect(more()).not.toHaveAttribute('disabled');
    await userEvent.tab();
    await userEvent.tab();
    expect(more()).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.click(more());
    await nextFrame();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('disables both buttons', async () => {
    render(<Publish disabled />);
    expect(main()).toBeDisabled();
    expect(more()).toBeDisabled();
    await userEvent.click(more());
    await nextFrame();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('dresses both buttons, and not those of the menu', async () => {
    render(
      <Publish variant="secondary" size="lg" defaultOpen menu={<Button>Inside the menu</Button>} />,
    );
    const inside = await screen.findByRole('button', { name: 'Inside the menu' });
    expect(inside).toHaveClass('bg-accent', 'min-h-8');
    const buttons = document.querySelectorAll('.button-group > button');
    expect(buttons).toHaveLength(2);
    expect(buttons[0]).toHaveClass('bg-button-secondary', 'min-h-12');
    expect(buttons[1]).toHaveClass('bg-button-secondary', 'size-12');
  });

  it('gives the props of a button to the action, the class and style to the group', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Publish
        ref={ref}
        id="publish"
        type="submit"
        data-testid="action"
        aria-describedby="help"
        className="w-full"
        style={{ marginTop: 4 }}
      />,
    );
    expect(ref.current).toBe(main());
    expect(main()).toHaveAttribute('id', 'publish');
    expect(main()).toHaveAttribute('type', 'submit');
    expect(main()).toHaveAttribute('aria-describedby', 'help');
    expect(screen.getByTestId('action')).toBe(main());
    expect(screen.getByRole('group')).toHaveClass('w-full');
    expect(screen.getByRole('group')).toHaveStyle({ marginTop: '4px' });
  });

  it('takes props for the popup', async () => {
    render(<Publish defaultOpen menuProps={{ className: 'w-80', id: 'other' }} />);
    const menu = await screen.findByRole('menu');
    expect(menu).toHaveClass('w-80');
    expect(menu).not.toHaveClass('w-60');
  });

  it('shows a new label, strictly too', async () => {
    const view = render(
      <StrictMode>
        <Publish />
      </StrictMode>,
    );
    view.rerender(
      <StrictMode>
        <Publish>Schedule</Publish>
      </StrictMode>,
    );
    await waitFor(() => expect(screen.queryByText('Publish')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Schedule' })).toBeInTheDocument();
  });

  it('takes a label that is more than text', () => {
    render(
      <Publish>
        <b>Publish</b>
      </Publish>,
    );
    expect(main()).toContainHTML('<b>Publish</b>');
  });

  it('breaks a word too long for any line', () => {
    render(<Publish>{'W'.repeat(40)}</Publish>);
    expect(screen.getByRole('button', { name: 'W'.repeat(40) })).toHaveClass('wrap-anywhere');
  });

  it('can be unmounted with the menu open', async () => {
    const view = render(<Publish defaultOpen />);
    await screen.findByRole('menu');
    view.unmount();
    expect(document.querySelector('[role=menu]')).toBeNull();
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));
});
