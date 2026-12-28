import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Trash } from 'lucide-react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations } from '../../../test/a11y';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '../../overlays/menu';
import { Modal, ModalContent } from '../../overlays/modal';
import { Tooltip } from '../../overlays/tooltip';
import { Button } from './button';
import { IconButton } from './icon-button';

const reason = 'Needs a connection';
const hint = () => document.querySelector('[data-unavailable-hint]');
const shown = () => waitFor(() => expect(hint()).toHaveTextContent(reason));
const hidden = () => waitFor(() => expect(hint()).not.toBeInTheDocument());

describe('an unavailable button', () => {
  it('stays in the Tab order, says why and does nothing', async () => {
    const onClick = vi.fn();
    render(
      <Button unavailable={reason} onClick={onClick}>
        Save
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).not.toBeDisabled();
    expect(button).toHaveAccessibleName('Save');
    expect(button).toHaveAccessibleDescription(reason);

    await userEvent.tab();
    expect(button).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
    await expectNoA11yViolations();
  });

  it('keeps the description it was given', () => {
    render(
      <>
        <p id="more">Saves the draft</p>
        <Button unavailable={reason} aria-describedby="more">
          Save
        </Button>
      </>,
    );
    expect(screen.getByRole('button')).toHaveAccessibleDescription(`Saves the draft ${reason}`);
  });

  it('shows the reason on a press, and takes it away on Escape and a press elsewhere', async () => {
    render(
      <>
        <Button unavailable={reason}>Save</Button>
        <p>Elsewhere</p>
      </>,
    );
    const button = screen.getByRole('button', { name: 'Save' });
    expect(hint()).not.toBeInTheDocument();
    await userEvent.click(button);
    await shown();
    expect(hint()).toHaveAttribute('aria-hidden', 'true');
    fireEvent.keyDown(document.body, { key: 'Escape' });
    await hidden();
    await userEvent.click(button);
    await shown();
    await userEvent.click(screen.getByText('Elsewhere'));
    await hidden();
  });

  it('closes its bubble before the dialog around it', async () => {
    render(
      <Modal defaultOpen>
        <ModalContent title="Edit">
          <Button unavailable={reason}>Save</Button>
        </ModalContent>
      </Modal>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await shown();
    await userEvent.keyboard('{Escape}');
    await hidden();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('does not send its form, also on Enter in a field', async () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <input aria-label="Name" />
        <Button type="submit" unavailable={reason}>
          Save
        </Button>
      </form>,
    );
    await userEvent.type(screen.getByLabelText('Name'), 'a{Enter}');
    await userEvent.click(screen.getByRole('button'));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('keeps focus and the element as it comes and goes', async () => {
    function Example() {
      const [offline, setOffline] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOffline((value) => !value)}>
            Toggle
          </button>
          <Button unavailable={offline ? reason : undefined}>Save</Button>
        </>
      );
    }
    render(<Example />);
    const button = screen.getByRole('button', { name: 'Save' });
    const toggle = screen.getByRole('button', { name: 'Toggle' });
    button.focus();
    act(() => toggle.click());
    expect(screen.getByRole('button', { name: 'Save' })).toBe(button);
    expect(button).toHaveFocus();
    expect(button).toHaveAccessibleDescription(reason);
    act(() => toggle.click());
    expect(button).not.toHaveAttribute('aria-disabled');
    expect(button).not.toHaveAttribute('data-disabled');
    expect(button).not.toHaveAccessibleDescription();
  });

  it('wins over disabled, and waits while loading', () => {
    const { rerender } = render(
      <Button disabled unavailable={reason}>
        Save
      </Button>,
    );
    expect(screen.getByRole('button')).not.toBeDisabled();
    rerender(
      <Button loading unavailable={reason}>
        Save
      </Button>,
    );
    expect(screen.getByRole('button')).not.toHaveAttribute('data-unavailable');
    expect(screen.getByRole('button')).not.toHaveAccessibleDescription();
  });

  it('opens no menu', async () => {
    render(
      <Menu>
        <MenuTrigger render={<Button unavailable={reason}>Options</Button>} />
        <MenuContent>
          <MenuItem>New</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const button = screen.getByRole('button', { name: 'Options' });
    await userEvent.click(button);
    button.focus();
    await userEvent.keyboard('{Enter}{ArrowDown}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('shows its reason instead of the tooltip around it', async () => {
    render(
      <Tooltip label="Delete" delay={0}>
        <IconButton aria-label="Delete" unavailable={reason}>
          <Trash />
        </IconButton>
      </Tooltip>,
    );
    const button = screen.getByRole('button', { name: 'Delete' });
    expect(button).toHaveAccessibleDescription(reason);
    await userEvent.tab();
    await shown();
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    await userEvent.tab();
    await hidden();
  });
});
