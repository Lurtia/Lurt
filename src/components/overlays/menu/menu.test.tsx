import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { File } from 'lucide-react';
import { createRef, StrictMode, useState, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Modal, ModalContent } from '../modal';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuHeader,
  MenuItem,
  MenuLinkItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSubmenu,
  MenuSubmenuTrigger,
  MenuTrigger,
} from './menu';
import * as stories from './menu.stories';

function Example({ children }: { children: ReactNode }) {
  return (
    <Menu>
      <MenuTrigger>Options</MenuTrigger>
      <MenuContent>{children}</MenuContent>
    </Menu>
  );
}

const trigger = () => screen.getByRole('button', { name: 'Options' });
const open = async () => {
  await userEvent.click(trigger());
  await screen.findByRole('menu');
};
const gone = () => waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());

describe('Menu', () => {
  it('opens from its trigger, runs an item and closes', async () => {
    const onClick = vi.fn();
    render(
      <Example>
        <MenuItem icon={<File />} shortcut="⌘N" onClick={onClick}>
          New file
        </MenuItem>
      </Example>,
    );
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    await open();
    expect(screen.getByRole('menu', { name: 'Options' })).toHaveClass('motion-pop', 'w-62');

    const item = screen.getByRole('menuitem', { name: /New file/ });
    expect(item).toHaveClass('min-h-10', 'motion-state', 'text-body-md', 'text-text');
    expect(item).toHaveTextContent('⌘N');
    await userEvent.click(item);
    expect(onClick).toHaveBeenCalledOnce();
    await gone();
  });

  it('moves with the arrow keys and closes on Escape, returning focus', async () => {
    render(
      <Example>
        <MenuItem>One</MenuItem>
        <MenuSeparator />
        <MenuItem>Two</MenuItem>
      </Example>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(screen.getByRole('menuitem', { name: 'One' })).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Two' })).toHaveFocus();
    expect(screen.getByRole('menuitem', { name: 'Two' })).toHaveAttribute('data-highlighted');
    expect(screen.getByRole('separator')).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    await gone();
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it('marks danger and ignores clicks on a disabled item', async () => {
    const onClick = vi.fn();
    render(
      <Example>
        <MenuItem variant="danger">Delete</MenuItem>
        <MenuItem disabled onClick={onClick}>
          Download
        </MenuItem>
      </Example>,
    );
    await open();
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveClass('text-danger');
    const disabled = screen.getByRole('menuitem', { name: 'Download' });
    expect(disabled).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(disabled);
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('toggles a checkbox item and keeps the menu open', async () => {
    const onCheckedChange = vi.fn();
    render(
      <Example>
        <MenuCheckboxItem onCheckedChange={onCheckedChange}>Favourite</MenuCheckboxItem>
      </Example>,
    );
    await open();
    const item = screen.getByRole('menuitemcheckbox', { name: 'Favourite' });
    expect(item).toHaveAttribute('aria-checked', 'false');
    expect(item.querySelector('.lucide-check')).not.toBeInTheDocument();

    await userEvent.click(item);
    expect(item).toHaveAttribute('aria-checked', 'true');
    expect(item.querySelector('.lucide-check')).toBeInTheDocument();
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());

    await userEvent.click(item);
    await waitFor(() => expect(item.querySelector('.lucide-check')).not.toBeInTheDocument());
  });

  it('picks one radio item, controlled', async () => {
    const onValueChange = vi.fn();
    render(
      <Example>
        <MenuRadioGroup value="a" onValueChange={onValueChange}>
          <MenuRadioItem value="a">A</MenuRadioItem>
          <MenuRadioItem value="b">B</MenuRadioItem>
        </MenuRadioGroup>
      </Example>,
    );
    await open();
    expect(screen.getByRole('menuitemradio', { name: 'A' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'B' }));
    expect(onValueChange).toHaveBeenCalledWith('b', expect.anything());
    expect(screen.getByRole('menuitemradio', { name: 'B' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });

  it('opens and leaves a submenu with the keyboard', async () => {
    render(
      <Example>
        <MenuSubmenu>
          <MenuSubmenuTrigger>Share</MenuSubmenuTrigger>
          <MenuContent>
            <MenuItem>Copy link</MenuItem>
          </MenuContent>
        </MenuSubmenu>
      </Example>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    const share = screen.getByRole('menuitem', { name: 'Share' });
    await waitFor(() => expect(share).toHaveFocus());
    expect(share.querySelector('.lucide-chevron-right')).toBeInTheDocument();

    await userEvent.keyboard('{ArrowRight}');
    const copy = await screen.findByRole('menuitem', { name: 'Copy link' });
    await waitFor(() => expect(copy).toHaveFocus());
    expect(share).toHaveAttribute('data-popup-open');
    expect(screen.getAllByRole('menu')[1]).toHaveClass('w-58');

    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(copy).not.toBeInTheDocument());
    expect(share).toHaveFocus();
  });

  it('renders a link item and a header', async () => {
    render(
      <Example>
        <MenuHeader avatar={<span>AK</span>} title="Anna" description="anna@lurt.dev" />
        <MenuLinkItem href="/profile">Profile</MenuLinkItem>
      </Example>,
    );
    await open();
    expect(screen.getByRole('menuitem', { name: 'Profile' })).toHaveAttribute('href', '/profile');
    expect(screen.getByRole('menu')).toHaveTextContent('anna@lurt.dev');
  });
});

describe('Menu state', () => {
  it('stays closed when the parent refuses to open it, and open when it refuses to close', async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <Menu open={false} onOpenChange={onOpenChange}>
        <MenuTrigger>Options</MenuTrigger>
        <MenuContent>
          <MenuItem>One</MenuItem>
        </MenuContent>
      </Menu>,
    );
    await userEvent.click(trigger());
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything()));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    rerender(
      <Menu open onOpenChange={onOpenChange}>
        <MenuTrigger>Options</MenuTrigger>
        <MenuContent>
          <MenuItem>One</MenuItem>
        </MenuContent>
      </Menu>,
    );
    await screen.findByRole('menu');
    await userEvent.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('opens on its own with defaultOpen', async () => {
    render(
      <Menu defaultOpen>
        <MenuTrigger>Options</MenuTrigger>
        <MenuContent>
          <MenuItem>One</MenuItem>
        </MenuContent>
      </Menu>,
    );
    await screen.findByRole('menu');
  });

  it('keeps a controlled check and choice that the parent does not change', async () => {
    render(
      <Example>
        <MenuCheckboxItem checked={false}>Favourite</MenuCheckboxItem>
        <MenuRadioGroup aria-label="Sort" defaultValue="name">
          <MenuRadioItem value="name">Name</MenuRadioItem>
          <MenuRadioItem value="date">Date</MenuRadioItem>
        </MenuRadioGroup>
      </Example>,
    );
    await open();
    const favourite = screen.getByRole('menuitemcheckbox', { name: 'Favourite' });
    await userEvent.click(favourite);
    expect(favourite).toHaveAttribute('aria-checked', 'false');

    // Uncontrolled.
    expect(screen.getByRole('group', { name: 'Sort' })).toHaveClass('flex', 'gap-1');
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Date' }));
    expect(screen.getByRole('menuitemradio', { name: 'Date' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  it('does not open while disabled', async () => {
    render(
      <Menu disabled>
        <MenuTrigger>Options</MenuTrigger>
        <MenuContent>
          <MenuItem>One</MenuItem>
        </MenuContent>
      </Menu>,
    );
    await userEvent.click(trigger());
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});

describe('Menu parts', () => {
  it('forward ref, className, style, data attributes and handlers', async () => {
    const refs = Array.from({ length: 10 }, () => createRef<HTMLDivElement>());
    const [button, popup, item, link, check, group, radio, sub, line, header] = refs;
    const onClick = vi.fn();
    const props = (name: string) => ({
      className: `own-${name}`,
      style: { color: 'red' },
      'data-testid': name,
    });
    render(
      <Menu>
        <MenuTrigger ref={button as never} {...props('button')}>
          Options
        </MenuTrigger>
        <MenuContent ref={popup as never} {...props('popup')}>
          <MenuHeader ref={header as never} {...props('header')} title="Anna" />
          <MenuItem ref={item} {...props('item')} onClick={onClick}>
            Item
          </MenuItem>
          <MenuLinkItem ref={link as never} {...props('link')} href="#a">
            Link
          </MenuLinkItem>
          <MenuCheckboxItem ref={check} {...props('check')}>
            Check
          </MenuCheckboxItem>
          <MenuRadioGroup ref={group as never} {...props('group')}>
            <MenuRadioItem ref={radio} {...props('radio')} value="a">
              Radio
            </MenuRadioItem>
          </MenuRadioGroup>
          <MenuSeparator ref={line as never} {...props('line')} />
          <MenuSubmenu>
            <MenuSubmenuTrigger ref={sub} {...props('sub')}>
              Sub
            </MenuSubmenuTrigger>
          </MenuSubmenu>
        </MenuContent>
      </Menu>,
    );
    await open();
    const names = 'button popup item link check group radio sub line header'.split(' ');
    for (const [index, name] of names.entries()) {
      const element = screen.getByTestId(name);
      expect(refs[index]!.current, name).toBe(element);
      expect(element, name).toHaveClass(`own-${name}`);
      expect(element.style.color, name).toBe('red');
    }
    await userEvent.click(screen.getByTestId('item'));
    expect(onClick).toHaveBeenCalledOnce();
    await gone();
  });

  it('closes on a link, unless told not to', async () => {
    render(
      <Example>
        <MenuLinkItem href="#stay" closeOnClick={false}>
          Stay
        </MenuLinkItem>
        <MenuLinkItem href="#go">Go</MenuLinkItem>
      </Example>,
    );
    await open();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Stay' }));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Go' }));
    await gone();
  });

  it('gives a key hint its own text direction', async () => {
    render(
      <Example>
        <MenuItem shortcut="⌘N">New</MenuItem>
      </Example>,
    );
    await open();
    expect(screen.getByText('⌘N')).toHaveAttribute('dir', 'auto');
  });
});

describe('Menu content', () => {
  it('copes with no items and with empty optional parts', async () => {
    render(
      <Example>
        <MenuHeader title="" description="" />
      </Example>,
    );
    await open();
    await userEvent.keyboard('{ArrowDown}{Enter}{End}');
    await userEvent.keyboard('{Escape}');
    await gone();
  });

  it('holds hundreds of items and wraps around them', async () => {
    render(
      <Example>
        {Array.from({ length: 300 }, (_, index) => (
          <MenuItem key={index}>Item {index}</MenuItem>
        ))}
      </Example>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Item 0' })).toHaveFocus());
    await userEvent.keyboard('{ArrowUp}');
    await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Item 299' })).toHaveFocus());
  });

  it('follows items added and removed while open, without losing focus to the page', async () => {
    function Changing() {
      const [items, setItems] = useState(['One', 'Two']);
      return (
        <Example>
          {items.map((name) => (
            <MenuItem
              key={name}
              closeOnClick={false}
              onClick={() => setItems((all) => [...all.filter((other) => other !== name), 'Three'])}
            >
              {name}
            </MenuItem>
          ))}
        </Example>
      );
    }
    render(<Changing />);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(screen.getByRole('menuitem', { name: 'One' })).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    expect(screen.queryByRole('menuitem', { name: 'One' })).not.toBeInTheDocument();
    // Focus moves to the neighbour, not to the page.
    await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Two' })).toHaveFocus());
    await userEvent.keyboard('{End}');
    expect(screen.getByRole('menuitem', { name: 'Three' })).toHaveFocus();
  });

  it('survives fast toggling, Strict Mode and unmounting while open', async () => {
    const { unmount } = render(
      <StrictMode>
        <Example>
          <MenuItem>One</MenuItem>
        </Example>
      </StrictMode>,
    );
    trigger().focus();
    for (let index = 0; index < 5; index++) {
      await userEvent.keyboard('{Enter}{Escape}');
    }
    await gone();
    await open();
    act(() => unmount());
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('keeps focus off the page when an item removes its own button', async () => {
    function Rows() {
      const [rows, setRows] = useState(['One', 'Two']);
      return (
        <ul>
          {rows.map((row) => (
            <li key={row}>
              <Menu>
                <MenuTrigger>Edit {row}</MenuTrigger>
                <MenuContent>
                  <MenuItem onClick={() => setRows((all) => all.filter((other) => other !== row))}>
                    Delete
                  </MenuItem>
                </MenuContent>
              </Menu>
            </li>
          ))}
        </ul>
      );
    }
    render(<Rows />);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(screen.getByRole('menuitem')).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Edit Two' })).toHaveFocus());
  });

  it('closes on Escape without closing the dialog around it', async () => {
    render(
      <Modal defaultOpen>
        <ModalContent title="Edit file">
          <Example>
            <MenuItem>One</MenuItem>
          </Example>
        </ModalContent>
      </Modal>,
    );
    await open();
    await userEvent.keyboard('{Escape}');
    await gone();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

describe('Menu accessibility', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is accessible when open, with every kind of item', async () => {
    render(
      <Example>
        <MenuHeader title="Anna" description="anna@lurt.dev" />
        <MenuSeparator />
        <MenuItem shortcut="⌘N">New</MenuItem>
        <MenuItem disabled>Download</MenuItem>
        <MenuLinkItem href="#help">Help</MenuLinkItem>
        <MenuCheckboxItem defaultChecked>Favourite</MenuCheckboxItem>
        <MenuRadioGroup aria-label="Sort" defaultValue="name">
          <MenuRadioItem value="name">Name</MenuRadioItem>
        </MenuRadioGroup>
      </Example>,
    );
    await open();
    await expectNoA11yViolations();
  });
});

describe('MenuGroup footnote', () => {
  it('describes its group and is no item', async () => {
    render(
      <Example>
        <MenuGroup label="Share" footnote="Anyone with the link can read." aria-describedby="more">
          <MenuItem>Copy link</MenuItem>
          <MenuItem>Send</MenuItem>
        </MenuGroup>
        <p id="more">Public.</p>
      </Example>,
    );
    await open();
    const group = screen.getByRole('group', { name: 'Share' });
    expect(group).toHaveAccessibleDescription('Public. Anyone with the link can read.');
    expect(screen.getAllByRole('menuitem')).toHaveLength(2);
    // Round the two items, past the footnote.
    for (const name of ['Copy link', 'Send', 'Copy link']) {
      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() => expect(screen.getByRole('menuitem', { name })).toHaveFocus());
    }
    await expectNoA11yViolations();
  });

  it('comes, changes and goes with the text', () => {
    const tree = (footnote?: string) => (
      <Menu defaultOpen>
        <MenuContent>
          <MenuGroup aria-label="Share" footnote={footnote}>
            <MenuItem>Copy link</MenuItem>
          </MenuGroup>
        </MenuContent>
      </Menu>
    );
    const { rerender } = render(tree());
    const group = () => screen.getByRole('group', { name: 'Share' });
    expect(group()).not.toHaveAttribute('aria-describedby');
    rerender(tree('One'));
    expect(group()).toHaveAccessibleDescription('One');
    rerender(tree('Two'));
    expect(group()).toHaveTextContent('Two');
    rerender(tree());
    expect(group()).not.toHaveAttribute('aria-describedby');
    rerender(tree(''));
    expect(group()).not.toHaveAttribute('aria-describedby');
    expect(group()).not.toHaveTextContent('Two');
  });
});
