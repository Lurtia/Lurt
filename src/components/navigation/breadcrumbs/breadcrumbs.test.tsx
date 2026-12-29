import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { House } from 'lucide-react';
import { createRef, StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Breadcrumb, Breadcrumbs } from './breadcrumbs';
import * as stories from './breadcrumbs.stories';

const Path = ({ names, onClick }: { names: string[]; onClick?: (name: string) => void }) => (
  <Breadcrumbs>
    {names.map((name, index) => (
      <Breadcrumb
        key={name}
        href={`#${name}`}
        current={index === names.length - 1}
        onClick={() => onClick?.(name)}
      >
        {name}
      </Breadcrumb>
    ))}
  </Breadcrumbs>
);

/** jsdom has no transitions: stands one in for exits, until `finish` is called. */
function holdExits() {
  let finish = () => {};
  const finished = new Promise<void>((resolve) => (finish = resolve));
  HTMLElement.prototype.getAnimations = () => [
    { finished, effect: { getComputedTiming: () => ({ endTime: 180 }) } } as unknown as Animation,
  ];
  return finish;
}

const separators = () =>
  screen.getAllByRole('listitem').map((item) => item.querySelectorAll('.lucide-chevron-right').length);

afterEach(() => {
  delete (HTMLElement.prototype as Partial<HTMLElement>).getAnimations;
});

describe('Breadcrumbs', () => {
  it('is a list of links in a navigation landmark, the last one current', () => {
    render(<Path names={['Home', 'Team', 'Members']} />);
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '#Home');
    expect(screen.getByRole('link', { name: 'Members' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Team' })).not.toHaveAttribute('aria-current');
  });

  it('is a button with only onClick and text with neither', async () => {
    const onClick = vi.fn();
    render(
      <Breadcrumbs>
        <Breadcrumb icon={<House />} onClick={onClick}>
          Home
        </Breadcrumb>
        <Breadcrumb current>Here</Breadcrumb>
      </Breadcrumbs>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Home' }));
    expect(onClick).toHaveBeenCalledOnce();
    // Text: an `a` without `href`, which is no link and takes no focus.
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    const here = screen.getByText('Here').closest('a');
    expect(here).not.toHaveAttribute('href');
    expect(here).toHaveAttribute('aria-current', 'page');
  });

  it('renders a router link given as render', () => {
    render(
      <Breadcrumbs>
        <Breadcrumb render={<a href="/routed" />}>Routed</Breadcrumb>
      </Breadcrumbs>,
    );
    expect(screen.getByRole('link', { name: 'Routed' })).toHaveAttribute('href', '/routed');
  });

  it('adds crumbs, and removes them once they have left', async () => {
    const { rerender } = render(<Path names={['Home', 'Team']} />);
    rerender(<Path names={['Home', 'Team', 'Members']} />);
    expect(screen.getByRole('link', { name: 'Members' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Team' })).not.toHaveAttribute('aria-current');

    rerender(<Path names={['Home']} />);
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(1));
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
  });

  it('keeps a leaving crumb, inert and out of the layout, until its exit finishes', async () => {
    const { rerender } = render(<Path names={['Home', 'Team']} />);
    const finish = holdExits();
    rerender(<Path names={['Home']} />);
    const leaving = screen.getByText('Team').closest('li')!;
    expect(leaving).toHaveAttribute('data-ending-style');
    expect(leaving).toHaveAttribute('inert');
    await waitFor(() => expect(leaving).toHaveStyle({ position: 'absolute' }));

    finish();
    await waitFor(() => expect(screen.queryByText('Team')).not.toBeInTheDocument());
  });

  it('takes back a crumb that returns before it has left', async () => {
    const { rerender } = render(<Path names={['Home', 'Team']} />);
    holdExits();
    rerender(<Path names={['Home']} />);
    const item = screen.getByText('Team').closest('li')!;
    await waitFor(() => expect(item).toHaveStyle({ position: 'absolute' }));
    rerender(<Path names={['Home', 'Team']} />);
    expect(screen.getByText('Team').closest('li')).toBe(item);
    expect(item).not.toHaveAttribute('inert');
    await waitFor(() => expect(item).not.toHaveAttribute('style'));
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('puts a separator before every crumb but the first', async () => {
    const { rerender } = render(<Path names={['Home', 'Team', 'Members']} />);
    expect(separators()).toEqual([0, 1, 1]);
    rerender(<Path names={['Workspaces', 'Home', 'Team', 'Members']} />);
    expect(separators()).toEqual([0, 1, 1, 1]);
    rerender(<Path names={['Team', 'Members']} />);
    await waitFor(() => expect(separators()).toEqual([0, 1]));
  });

  it('keeps the focus on a link that becomes the current page', async () => {
    const trail = (names: string[]) => (
      <Breadcrumbs>
        {names.map((name, index) => (
          <Breadcrumb
            key={name}
            current={index === names.length - 1}
            href={index === names.length - 1 ? undefined : `#${name}`}
          >
            {name}
          </Breadcrumb>
        ))}
      </Breadcrumbs>
    );
    const { rerender } = render(trail(['Home', 'Team', 'Members']));
    const team = screen.getByRole('link', { name: 'Team' });
    act(() => team.focus());
    rerender(trail(['Home', 'Team']));
    await waitFor(() => expect(team).toHaveAttribute('tabindex', '-1'));
    expect(team).toHaveFocus();
    expect(screen.getByText('Team').closest('a')).toBe(team);

    // Gone again once the focus has moved on.
    act(() => team.blur());
    expect(team).not.toHaveAttribute('tabindex');
  });

  it('moves the focus to the current crumb when the focused one is removed', async () => {
    const { rerender } = render(<Path names={['Home', 'Team', 'Members']} />);
    act(() => screen.getByRole('link', { name: 'Members' }).focus());
    rerender(<Path names={['Home']} />);
    await waitFor(() => expect(screen.getByRole('link', { name: 'Home' })).toHaveFocus());
  });

  it('leaves the focus alone where it has moved elsewhere', async () => {
    const trail = (names: string[]) => (
      <>
        <Path names={names} />
        <button type="button">Elsewhere</button>
      </>
    );
    const { rerender } = render(trail(['Home', 'Team']));
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    rerender(trail(['Home']));
    await act(() => Promise.resolve());
    expect(screen.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
  });

  it('gives the nav and the pill their ref, props and handlers', async () => {
    const nav = createRef<HTMLElement>();
    const pill = createRef<HTMLAnchorElement>();
    const onNav = vi.fn();
    const onPill = vi.fn();
    render(
      <Breadcrumbs
        ref={nav}
        id="trail"
        data-test="trail"
        aria-label="Okruszki"
        className="w-full"
        style={{ marginTop: 4 }}
        onClick={onNav}
      >
        <Breadcrumb
          ref={pill}
          href="#home"
          id="home"
          data-test="home"
          aria-describedby="hint"
          className="px-6"
          style={{ marginTop: 2 }}
          onClick={onPill}
        >
          Home
        </Breadcrumb>
      </Breadcrumbs>,
    );
    expect(nav.current).toBe(screen.getByRole('navigation', { name: 'Okruszki' }));
    expect(nav.current).toHaveAttribute('id', 'trail');
    expect(nav.current).toHaveAttribute('data-test', 'trail');
    expect(nav.current).toHaveClass('w-full');
    expect(nav.current).not.toHaveClass('w-fit');
    expect(nav.current).toHaveStyle({ marginTop: '4px' });

    const link = screen.getByRole('link', { name: 'Home' });
    expect(pill.current).toBe(link);
    expect(link).toHaveAttribute('id', 'home');
    expect(link).toHaveAttribute('data-test', 'home');
    expect(link).toHaveAttribute('aria-describedby', 'hint');
    expect(link).toHaveClass('px-6', 'rounded-control-sm');
    expect(link).not.toHaveClass('px-3');
    expect(link).toHaveStyle({ marginTop: '2px' });
    await userEvent.click(link);
    expect(onPill).toHaveBeenCalledOnce();
    expect(onNav).toHaveBeenCalledOnce();
  });

  it('keeps the style and inert a caller gives a pill', async () => {
    const trail = (names: string[]) => (
      <Breadcrumbs>
        {names.map((name) => (
          <Breadcrumb key={name} href="#" inert style={{ position: 'relative', zIndex: 1 }}>
            {name}
          </Breadcrumb>
        ))}
      </Breadcrumbs>
    );
    const { rerender } = render(trail(['Home']));
    rerender(trail(['Home', 'Team']));
    await act(() => Promise.resolve());
    const home = screen.getByText('Home').closest('a')!;
    expect(home).toHaveStyle({ position: 'relative', zIndex: '1' });
  });

  it('cross-fades a label that is text when it changes', async () => {
    const trail = (label: string) => (
      <Breadcrumbs>
        <Breadcrumb href="#">{label}</Breadcrumb>
      </Breadcrumbs>
    );
    const { rerender } = render(trail('Project 12'));
    const finish = holdExits();
    rerender(trail('Atlas'));
    // The old label stays while it fades, and is no longer part of the name.
    expect(screen.getByText('Project 12').closest('[inert]')).not.toBeNull();
    expect(screen.getByText('Atlas').closest('[inert]')).toBeNull();
    finish();
    await waitFor(() => expect(screen.queryByText('Project 12')).not.toBeInTheDocument());
    expect(screen.getByRole('link', { name: 'Atlas' })).toBeInTheDocument();
  });

  it('adds a title and icon that arrive, and lets the icon fade out again', async () => {
    const trail = (label?: string) => (
      <Breadcrumbs>
        <Breadcrumb href="#" aria-label="Project" icon={label ? <House /> : undefined}>
          {label}
        </Breadcrumb>
      </Breadcrumbs>
    );
    const { rerender } = render(trail());
    const link = screen.getByRole('link');
    expect(link.querySelector('svg')).toBeNull();
    rerender(trail('Atlas'));
    expect(screen.getByText('Atlas')).toBeInTheDocument();
    expect(link.querySelector('svg')).not.toBeNull();

    const finish = holdExits();
    rerender(trail());
    expect(link.querySelector('svg')!.closest('[data-ending-style]')).not.toBeNull();
    finish();
    await waitFor(() => expect(link.querySelector('svg')).toBeNull());
  });

  it('leaves a label that is not text as the pill’s own children', () => {
    render(
      <Breadcrumbs>
        <Breadcrumb href="#">
          <b>Home</b>
        </Breadcrumb>
      </Breadcrumbs>,
    );
    expect(screen.getByText('Home').parentElement).toBe(screen.getByRole('link'));
  });

  it('keeps the focus in the landmark when the trail empties', async () => {
    const { rerender } = render(<Path names={['Home']} />);
    act(() => screen.getByRole('link', { name: 'Home' }).focus());
    rerender(<Path names={[]} />);
    const nav = screen.getByRole('navigation');
    await waitFor(() => expect(nav).toHaveFocus());
    act(() => nav.blur());
    expect(nav).not.toHaveAttribute('tabindex');
  });

  it('is a button when the current crumb has only onClick', () => {
    render(
      <Breadcrumbs>
        <Breadcrumb current onClick={() => {}}>
          Here
        </Breadcrumb>
      </Breadcrumbs>,
    );
    expect(screen.getByRole('button', { name: 'Here' })).toHaveAttribute('aria-current', 'page');
  });

  it('draws an empty trail, one crumb, hundreds of them and ones without a label', async () => {
    const { rerender } = render(<Breadcrumbs>{null}</Breadcrumbs>);
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();

    rerender(<Path names={['Home']} />);
    expect(separators()).toEqual([0]);

    rerender(<Path names={Array.from({ length: 300 }, (_, index) => `Page ${index}`)} />);
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(300));

    rerender(
      <Breadcrumbs>
        {false}
        <Breadcrumb href="#" icon={<House />} aria-label="Home" />
        {'stray text'}
        <Breadcrumb current>{''}</Breadcrumb>
      </Breadcrumbs>,
    );
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(2));
    expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument();
  });

  it('works in Strict Mode and unmounts halfway through a change', async () => {
    const error = vi.spyOn(console, 'error');
    const trail = (names: string[]) => (
      <StrictMode>
        <Path names={names} />
      </StrictMode>
    );
    const { rerender, unmount } = render(trail(['Home', 'Team']));
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    const finish = holdExits();
    rerender(trail(['Home', 'Projects']));
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    unmount();
    finish();
    await act(() => Promise.resolve());
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it('has accessible stories', async () => {
    await expectStoriesAccessible(stories);
  });

  it('is accessible while a crumb is leaving', async () => {
    const { rerender } = render(<Path names={['Home', 'Team']} />);
    holdExits();
    rerender(<Path names={['Home']} />);
    await expectNoA11yViolations();
  });
});
