import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Folder, House } from 'lucide-react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';

import { DockedDrawer, DockedDrawerItem, type DockedDrawerProps } from './docked-drawer';
import * as stories from './docked-drawer.stories';

function Example({ onClick, ...props }: Partial<DockedDrawerProps> & { onClick?: () => void }) {
  return (
    <DockedDrawer
      aria-label="Main"
      brand={{ mark: 'L', name: 'Lurt' }}
      account={{ avatar: <span>AK</span>, name: 'Anna Kowalska' }}
      {...props}
    >
      <DockedDrawerItem icon={<House />} current>
        Home
      </DockedDrawerItem>
      <DockedDrawerItem icon={<Folder />} onClick={onClick}>
        Projects
      </DockedDrawerItem>
      <DockedDrawerItem icon={<Folder />} render={<a href="/files" />}>
        Files
      </DockedDrawerItem>
      <DockedDrawerItem icon={<Folder />} disabled onClick={onClick}>
        Archive
      </DockedDrawerItem>
    </DockedDrawer>
  );
}

const item = (name: string) => screen.getByRole('button', { name });

describe('DockedDrawer', () => {
  it('is a navigation landmark that marks the current page', () => {
    render(<Example />);
    expect(screen.getByRole('navigation', { name: 'Main' })).toHaveAttribute(
      'data-mode',
      'expanded',
    );
    expect(item('Home')).toHaveAttribute('aria-current', 'page');
    expect(item('Home')).toHaveClass('bg-accent', 'text-on-accent');
    expect(item('Projects')).not.toHaveAttribute('aria-current');
  });

  it('keeps the labels as names in the rail, and animates the change', () => {
    const { rerender } = render(<Example />);
    const nav = screen.getByRole('navigation');
    expect(nav).toHaveClass('w-60', 'motion-rail-width');

    rerender(<Example mode="rail" />);
    expect(nav).toHaveClass('w-17', 'motion-rail-width');
    expect(item('Projects')).toHaveClass('w-max', 'min-w-full');
    expect(item('Projects').querySelector('.motion-rail-reveal')).toHaveClass('rail-collapsed');
    expect(screen.getByText('Anna Kowalska')).toBeInTheDocument();
  });

  it('is used with the pointer and the keyboard', async () => {
    const onClick = vi.fn();
    render(<Example mode="rail" onClick={onClick} />);
    await userEvent.click(item('Projects'));
    await userEvent.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('renders a link', () => {
    render(<Example />);
    const link = screen.getByRole('link', { name: 'Files' });
    expect(link).toHaveAttribute('href', '/files');
    expect(link).not.toHaveAttribute('type');
  });

  it('ignores a disabled item', async () => {
    const onClick = vi.fn();
    render(<Example onClick={onClick} />);
    await userEvent.click(item('Archive'));
    expect(item('Archive')).toBeDisabled();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));

  it.each(['expanded', 'rail'] as const)('is accessible when %s', async (mode) => {
    render(<Example mode={mode} />);
    await expectNoA11yViolations();
  });

  it('is one Tab stop per enabled item, in reading order', async () => {
    render(<Example />);
    for (const element of [item('Home'), item('Projects'), screen.getByRole('link')]) {
      await userEvent.tab();
      expect(element).toHaveFocus();
    }
    await userEvent.tab();
    expect(document.body).toHaveFocus();
  });

  it('keeps a disabled link from being followed or acted on', async () => {
    const onClick = vi.fn();
    render(
      <DockedDrawer aria-label="Main">
        <DockedDrawerItem icon={<Folder />} disabled render={<a href="#team" />} onClick={onClick}>
          Team
        </DockedDrawerItem>
      </DockedDrawer>,
    );
    const link = screen.getByRole('link', { name: 'Team' });
    expect(link).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(link);
    link.focus();
    await userEvent.keyboard('{Enter}');
    expect(onClick).not.toHaveBeenCalled();
    expect(window.location.hash).toBe('');
  });

  it('forwards refs, attributes, classes and handlers', async () => {
    const nav = createRef<HTMLElement>();
    const button = createRef<HTMLButtonElement>();
    const handlers = { onClick: vi.fn(), onBlur: vi.fn(), onPointerLeave: vi.fn() };
    render(
      <DockedDrawer ref={nav} id="nav" data-kind="main" aria-label="Main" className="h-60">
        <DockedDrawerItem
          ref={button}
          icon={<House />}
          className="font-bold"
          style={{ color: 'red' }}
          data-page="home"
          aria-current="location"
          {...handlers}
        >
          Home
        </DockedDrawerItem>
      </DockedDrawer>,
    );
    expect(nav.current).toBe(screen.getByRole('navigation'));
    expect(nav.current).toHaveAttribute('data-kind', 'main');
    expect(nav.current).toHaveClass('h-60', 'w-60');
    expect(button.current).toBe(item('Home'));
    expect(button.current).toHaveClass('font-bold', 'rounded-control');
    expect(button.current!.style.color).toBe('red');
    expect(button.current).toHaveAttribute('data-page', 'home');
    expect(button.current).toHaveAttribute('aria-current', 'location');
    await userEvent.hover(button.current!);
    await userEvent.click(button.current!);
    await userEvent.unhover(button.current!);
    await userEvent.tab();
    expect(handlers.onClick).toHaveBeenCalledOnce();
    expect(handlers.onPointerLeave).toHaveBeenCalled();
    expect(handlers.onBlur).toHaveBeenCalledOnce();
  });

  it('dismisses a rail label on Escape until the focus leaves', async () => {
    render(<Example mode="rail" />);
    await userEvent.tab();
    await userEvent.keyboard('{Escape}');
    expect(item('Home')).toHaveAttribute('data-dismissed');
    await userEvent.tab();
    expect(item('Home')).not.toHaveAttribute('data-dismissed');
  });

  it('works with no brand, account or items, and with hundreds', () => {
    const { rerender } = render(<DockedDrawer aria-label="Main">{null}</DockedDrawer>);
    expect(screen.getByRole('navigation')).toBeInTheDocument();
    rerender(
      <DockedDrawer aria-label="Main">
        {Array.from({ length: 300 }, (_, index) => (
          <DockedDrawerItem key={index} icon={<House />}>
            Page {index}
          </DockedDrawerItem>
        ))}
      </DockedDrawer>,
    );
    expect(screen.getAllByRole('button')).toHaveLength(300);
  });
  it.each([
    ['the next one', 'Team', 'Settings'],
    ['the one before when it was last', 'Settings', 'Team'],
  ])('moves focus from a removed item to %s', async (_, removed, next) => {
    const items = (names: string[]) => (
      <DockedDrawer aria-label="Main">
        {names.map((name) => (
          <DockedDrawerItem key={name} icon={<House />}>
            {name}
          </DockedDrawerItem>
        ))}
      </DockedDrawer>
    );
    const all = ['Home', 'Team', 'Settings'];
    const { rerender } = render(items(all));
    item(removed).focus();
    rerender(items(all.filter((name) => name !== removed)));
    expect(item(next)).toHaveFocus();
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: removed })).not.toBeInTheDocument(),
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

});
