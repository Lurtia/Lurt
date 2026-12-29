import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { House, Plus, User } from 'lucide-react';
import { createRef, StrictMode, useState, type ComponentProps } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import {
  BottomNavigation,
  BottomNavigationAction,
  BottomNavigationItem,
  type BottomNavigationProps,
} from './bottom-navigation';
import * as stories from './bottom-navigation.stories';

const Example = (props: BottomNavigationProps) => (
  <BottomNavigation defaultValue="Home" {...props}>
    <BottomNavigationItem icon={<House />}>Home</BottomNavigationItem>
    <BottomNavigationItem icon={<User />}>Profile</BottomNavigationItem>
  </BottomNavigation>
);

const newAction = (props?: Partial<ComponentProps<typeof BottomNavigationAction>>) => (
  <BottomNavigationAction aria-label="New" {...props}>
    <Plus />
  </BottomNavigationAction>
);

const item = (name: string) => screen.getByRole('button', { name });
const current = () => document.querySelectorAll('[aria-current]');
const pills = () => document.querySelectorAll('[data-indicator]');

describe('BottomNavigation', () => {
  it('is a navigation landmark with the active item current', () => {
    render(<Example />);
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    expect(item('Home')).toHaveAttribute('aria-current', 'page');
    expect(item('Profile')).not.toHaveAttribute('aria-current');
  });

  it('takes a translated name', () => {
    render(<Example aria-label="Główne" />);
    expect(screen.getByRole('navigation', { name: 'Główne' })).toBeInTheDocument();
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is accessible with an action, and with nothing current', async () => {
    render(<Example value="" action={newAction()} />);
    await expectNoA11yViolations();
  });

  describe('choosing', () => {
    it('moves on click and by keyboard', async () => {
      const onValueChange = vi.fn();
      render(<Example onValueChange={onValueChange} />);
      await userEvent.click(item('Profile'));
      expect(item('Profile')).toHaveAttribute('aria-current', 'page');
      await userEvent.tab({ shift: true });
      await userEvent.keyboard('{Enter}');
      expect(item('Home')).toHaveAttribute('aria-current', 'page');
      await userEvent.tab();
      await userEvent.keyboard(' ');
      expect(onValueChange.mock.calls).toEqual([['Profile'], ['Home'], ['Profile']]);
    });

    it('is one Tab stop per destination, then the action', async () => {
      render(<Example action={newAction()} />);
      for (const name of ['Home', 'Profile', 'New']) {
        await userEvent.tab();
        expect(item(name)).toHaveFocus();
      }
    });

    it('says nothing when the current item is chosen again', async () => {
      const onValueChange = vi.fn();
      render(<Example onValueChange={onValueChange} />);
      await userEvent.dblClick(item('Home'));
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('stays put on a controlled value the parent does not change', async () => {
      const onValueChange = vi.fn();
      render(<Example value="Home" onValueChange={onValueChange} />);
      await userEvent.click(item('Profile'));
      expect(onValueChange).toHaveBeenCalledWith('Profile');
      expect(item('Home')).toHaveAttribute('aria-current', 'page');
    });

    it('follows a controlled value, to none and back', async () => {
      const { rerender } = render(<Example value="Home" />);
      await waitFor(() => expect(pills()).toHaveLength(1));
      rerender(<Example value="" />);
      expect(current()).toHaveLength(0);
      await waitFor(() => expect(pills()).toHaveLength(0));
      rerender(<Example value="Profile" />);
      expect(item('Profile')).toHaveAttribute('aria-current', 'page');
      await waitFor(() => expect(pills()).toHaveLength(1));
    });

    it('matches `value`, else `href`, else the label', () => {
      render(
        <BottomNavigation value="b">
          <BottomNavigationItem href="b" value="a" icon={<User />}>
            With value
          </BottomNavigationItem>
          <BottomNavigationItem href="b" icon={<User />}>
            With href
          </BottomNavigationItem>
          <BottomNavigationItem icon={<User />}>b</BottomNavigationItem>
          <BottomNavigationItem icon={<User />}>
            <span>not text</span>
          </BottomNavigationItem>
        </BottomNavigation>,
      );
      expect([...current()].map((element) => element.textContent)).toEqual(['With href', 'b']);
    });
  });

  describe('links', () => {
    const Links = ({ target }: { target?: string }) => {
      const [value, setValue] = useState('/home');
      return (
        <BottomNavigation value={value} onValueChange={setValue}>
          <BottomNavigationItem href="/home" icon={<House />}>
            Home
          </BottomNavigationItem>
          <BottomNavigationItem href="/me" target={target} icon={<User />}>
            Profile
          </BottomNavigationItem>
        </BottomNavigation>
      );
    };
    const profile = () => screen.getByRole('link', { name: 'Profile' });
    // jsdom cannot follow a link and says so.
    const stay = (event: Event) => event.preventDefault();

    it('are links when items have an href', async () => {
      document.addEventListener('click', stay);
      render(<Links />);
      expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
      await userEvent.click(profile());
      expect(profile()).toHaveAttribute('aria-current', 'page');
      document.removeEventListener('click', stay);
    });

    it.each(['Meta', 'Control', 'Shift', 'Alt'])(
      'leaves the current item when %s opens the link elsewhere',
      async (key) => {
        document.addEventListener('click', stay);
        const user = userEvent.setup();
        render(<Links />);
        await user.keyboard(`{${key}>}`);
        await user.click(profile());
        expect(profile()).not.toHaveAttribute('aria-current');
        document.removeEventListener('click', stay);
      },
    );

    it('leaves the current item for a link to a new tab', async () => {
      document.addEventListener('click', stay);
      render(<Links target="_blank" />);
      await userEvent.click(profile());
      expect(profile()).not.toHaveAttribute('aria-current');
      document.removeEventListener('click', stay);
    });

    it('takes a router link through `render`', async () => {
      const navigate = vi.fn();
      render(
        <BottomNavigation>
          <BottomNavigationItem
            value="/me"
            icon={<User />}
            render={
              <a
                href="/me"
                onClick={(event) => {
                  event.preventDefault();
                  navigate();
                }}
              />
            }
          >
            Profile
          </BottomNavigationItem>
        </BottomNavigation>,
      );
      await userEvent.click(profile());
      expect(navigate).toHaveBeenCalledOnce();
      expect(profile()).toHaveAttribute('aria-current', 'page');
    });
  });

  describe('forwarding', () => {
    it('gives the nav its ref and props', async () => {
      const ref = createRef<HTMLElement>();
      const onClick = vi.fn();
      render(
        <Example
          ref={ref}
          id="bar"
          className="mine"
          style={{ order: 2 }}
          data-test="bar"
          aria-describedby="hint"
          onClick={onClick}
        />,
      );
      const nav = screen.getByRole('navigation');
      expect(ref.current).toBe(nav);
      expect(nav).toHaveAttribute('id', 'bar');
      expect(nav).toHaveAttribute('data-test', 'bar');
      expect(nav).toHaveAttribute('aria-describedby', 'hint');
      expect(nav).toHaveClass('mine', 'flex');
      expect(nav).toHaveStyle({ order: '2' });
      await userEvent.click(item('Profile'));
      expect(onClick).toHaveBeenCalledOnce();
    });

    it('gives items their ref and props, keeping both click handlers', async () => {
      const ref = createRef<HTMLButtonElement>();
      const onClick = vi.fn();
      render(
        <BottomNavigation>
          <BottomNavigationItem
            ref={ref}
            id="me"
            className="mine"
            style={{ order: 2 }}
            data-test="me"
            onClick={onClick}
            icon={<User />}
          >
            Profile
          </BottomNavigationItem>
        </BottomNavigation>,
      );
      expect(ref.current).toBe(item('Profile'));
      expect(item('Profile')).toHaveAttribute('type', 'button');
      expect(item('Profile')).toHaveAttribute('id', 'me');
      expect(item('Profile')).toHaveAttribute('data-test', 'me');
      expect(item('Profile')).toHaveClass('mine', 'flex');
      expect(item('Profile')).toHaveStyle({ order: '2' });
      await userEvent.click(item('Profile'));
      expect(onClick).toHaveBeenCalledOnce();
      expect(item('Profile')).toHaveAttribute('aria-current', 'page');
    });

    it('gives the action its ref and props', async () => {
      const ref = createRef<HTMLButtonElement>();
      const onClick = vi.fn();
      render(
        <Example
          action={newAction({ ref, onClick, id: 'new', className: 'mine', style: { order: 2 } })}
        />,
      );
      expect(ref.current).toBe(item('New'));
      expect(item('New')).toHaveAttribute('id', 'new');
      expect(item('New')).toHaveClass('mine', 'shrink-0');
      expect(item('New')).toHaveStyle({ order: '2' });
      await userEvent.click(item('New'));
      expect(onClick).toHaveBeenCalledOnce();
    });
  });

  describe('looks', () => {
    it.each(['tiles', 'dock', 'line'] as const)('keeps the label as the name in %s', (variant) => {
      render(<Example variant={variant} />);
      expect(item('Home')).toBeInTheDocument();
      expect(pills()).toHaveLength(1);
      expect(screen.getByText('Home').classList.contains('sr-only')).toBe(variant === 'dock');
    });

    it.each([
      ['rounded', 'group-data-first/item:rounded-s-lg'],
      ['full', 'group-data-first/item:rounded-s-[min(var(--lurt-radius-control,9999px),1.875rem)]'],
    ] as const)('rounds the outer tiles on their outer side when %s', (shape, expected) => {
      render(<Example shape={shape} />);
      expect(item('Home')).toHaveClass('rounded-xs', expected);
    });
  });

  // No script has measured anything yet, and the text on the accent is white.
  describe('before it is measured', () => {
    it.each(['tiles', 'dock'] as const)('the current %s item paints itself', (variant) => {
      const host = document.createElement('div');
      host.innerHTML = renderToString(<Example variant={variant} />);
      const [home, profile] = host.querySelectorAll('button');
      expect(home).toHaveClass('before:bg-accent');
      expect(profile).not.toHaveClass('before:bg-accent');
      expect(host.querySelector('[data-indicator]')).toBeNull();
    });

    it('the current line item paints its marker', () => {
      const host = document.createElement('div');
      host.innerHTML = renderToString(<Example variant="line" />);
      const [home, profile] = host.querySelectorAll('[data-marker]');
      expect(home).toHaveClass('bg-accent');
      expect(profile).not.toHaveClass('bg-accent');
    });

    it('and then leaves it to the pill', async () => {
      render(<Example />);
      await waitFor(() => expect(item('Home')).not.toHaveClass('before:bg-accent'));
      expect(pills()).toHaveLength(1);
    });
  });

  describe('action', () => {
    it('comes and goes', async () => {
      const onClick = vi.fn();
      const action = newAction({ onClick });
      const { rerender } = render(<Example />);
      rerender(<Example shape="full" action={action} />);
      await userEvent.click(item('New'));
      expect(onClick).toHaveBeenCalledOnce();
      expect(item('New')).toHaveClass('size-15', 'rounded-control');
      rerender(<Example />);
      await waitFor(() => expect(screen.queryByRole('button', { name: 'New' })).toBeNull());
    });

    it('hands focus to the current item when it leaves with it', () => {
      const { rerender } = render(<Example value="Profile" action={newAction()} />);
      item('New').focus();
      rerender(<Example value="Profile" />);
      expect(item('Profile')).toHaveFocus();
    });

    it('hands focus to the first item when none is current', () => {
      const { rerender } = render(<Example value="" action={newAction()} />);
      item('New').focus();
      rerender(<Example value="" />);
      expect(item('Home')).toHaveFocus();
    });

    it('leaves focus alone when it is elsewhere', () => {
      const { rerender } = render(<Example action={newAction()} />);
      item('Profile').focus();
      rerender(<Example />);
      expect(item('Profile')).toHaveFocus();
    });

    it('keeps the old icon while it fades into the next one', async () => {
      const { rerender } = render(<Example action={newAction()} />);
      rerender(
        <Example
          action={
            <BottomNavigationAction aria-label="Edit">
              <User />
            </BottomNavigationAction>
          }
        />,
      );
      await waitFor(() => expect(item('Edit').querySelectorAll('svg')).toHaveLength(1));
      expect(item('Edit').querySelector('.lucide-user')).toBeInTheDocument();
    });

    it('takes no press when disabled', async () => {
      const onClick = vi.fn();
      render(<Example action={newAction({ disabled: true, onClick })} />);
      await userEvent.click(item('New'));
      expect(item('New')).toBeDisabled();
      expect(onClick).not.toHaveBeenCalled();
    });
  });

  describe('destinations coming and going', () => {
    const Items = ({ names, value = '' }: { names: string[]; value?: string }) => (
      <BottomNavigation value={value}>
        {names.map((name) => (
          <BottomNavigationItem key={name} icon={<User />}>
            {name}
          </BottomNavigationItem>
        ))}
      </BottomNavigation>
    );
    const listed = () => screen.getAllByRole('listitem').map((entry) => entry.textContent);

    /** Transitions that end when told to, which jsdom does not have itself. */
    function transitions() {
      let finish = () => {};
      const finished = new Promise<void>((resolve) => (finish = resolve));
      Element.prototype.getAnimations = () => [{ finished } as unknown as Animation];
      return async () => {
        finish();
        await act(async () => {});
      };
    }
    afterEach(() => {
      delete (Element.prototype as Partial<Element>).getAnimations;
    });

    it('adds and removes them in place', () => {
      const { rerender } = render(<Items names={['A', 'C']} />);
      rerender(<Items names={['A', 'B', 'C', 'D']} />);
      expect(listed()).toEqual(['A', 'B', 'C', 'D']);
      rerender(<Items names={['B', 'D']} />);
      expect(listed()).toEqual(['B', 'D']);
      expect(document.querySelectorAll('[data-moving], [data-collapsed]')).toHaveLength(0);
    });

    it('keeps one that is removed, out of reach, until it has folded away', async () => {
      const { rerender } = render(<Items names={['A', 'B', 'C']} />);
      const end = transitions();
      rerender(<Items names={['A', 'C']} />);
      expect(listed()).toEqual(['A', 'B', 'C']);
      const leaving = screen.getAllByRole('listitem', { hidden: true })[1]!;
      expect(leaving).toHaveAttribute('data-collapsed');
      expect(leaving.inert).toBe(true);
      await end();
      expect(listed()).toEqual(['A', 'C']);
    });

    it('takes back one that returns before it is gone', async () => {
      const { rerender } = render(<Items names={['A', 'B']} />);
      const end = transitions();
      rerender(<Items names={['A']} />);
      const leaving = screen.getAllByRole('listitem', { hidden: true })[1]!;
      rerender(<Items names={['A', 'B']} />);
      expect(screen.getAllByRole('listitem')[1]).toBe(leaving);
      expect(leaving).not.toHaveAttribute('data-collapsed');
      expect(leaving.inert).toBe(false);
      await end();
      expect(listed()).toEqual(['A', 'B']);
      expect(leaving).not.toHaveAttribute('data-moving');
    });

    it('gives the outer corners and the leading place to those that stay', () => {
      const { rerender } = render(<Items names={['A', 'B', 'C']} />);
      transitions();
      rerender(<Items names={['B']} />);
      const [a, b, c] = screen.getAllByRole('listitem', { hidden: true });
      // One leaving from an end keeps its corner while the next one takes it.
      for (const entry of [a, b]) expect(entry).toHaveAttribute('data-first');
      for (const entry of [b, c]) expect(entry).toHaveAttribute('data-last');
    });

    it.each([
      ['the current one', 'C', 'C'],
      ['the next one when none is current', '', 'C'],
    ])('hands focus to %s when the focused one leaves', (_, value, expected) => {
      const { rerender } = render(<Items names={['A', 'B', 'C']} />);
      item('B').focus();
      rerender(<Items names={['A', 'C']} value={value} />);
      expect(item(expected)).toHaveFocus();
    });

    it('hands focus back when the focused one was last', () => {
      const { rerender } = render(<Items names={['A', 'B']} />);
      item('B').focus();
      rerender(<Items names={['A']} />);
      expect(item('A')).toHaveFocus();
    });

    it('gives each destination of a fragment an item of its own', () => {
      render(
        <BottomNavigation>
          <>
            <BottomNavigationItem icon={<User />}>A</BottomNavigationItem>
            <BottomNavigationItem icon={<User />}>B</BottomNavigationItem>
          </>
          {false}
          <BottomNavigationItem icon={<User />}>C</BottomNavigationItem>
        </BottomNavigation>,
      );
      expect(listed()).toEqual(['A', 'B', 'C']);
    });

    it('works in Strict Mode', () => {
      const { rerender } = render(<Items names={['A']} />, { wrapper: StrictMode });
      rerender(<Items names={['A', 'B']} />);
      rerender(<Items names={['B']} />);
      expect(listed()).toEqual(['B']);
    });
  });

  describe('content', () => {
    it('renders with no destinations and with one', () => {
      const { rerender } = render(<BottomNavigation />);
      expect(screen.queryByRole('listitem')).toBeNull();
      rerender(
        <BottomNavigation>
          <BottomNavigationItem icon={<User />}>Profile</BottomNavigationItem>
        </BottomNavigation>,
      );
      expect(screen.getAllByRole('listitem')).toHaveLength(1);
    });

    it('lets the pill go with a current destination that is removed', async () => {
      const items = (names: string[]) => (
        <BottomNavigation value="Profile">
          {names.map((name) => (
            <BottomNavigationItem key={name} icon={<User />}>
              {name}
            </BottomNavigationItem>
          ))}
        </BottomNavigation>
      );
      const { rerender } = render(items(['Home', 'Profile']));
      await waitFor(() => expect(pills()).toHaveLength(1));
      rerender(items(['Home']));
      await waitFor(() => expect(pills()).toHaveLength(0));
    });

    it('keeps one pill and both handlers in Strict Mode, and unmounts mid-change', async () => {
      const { unmount } = render(
        <StrictMode>
          <Example action={newAction()} />
        </StrictMode>,
      );
      await userEvent.click(item('Profile'));
      expect(pills()).toHaveLength(1);
      unmount();
    });
  });
});
