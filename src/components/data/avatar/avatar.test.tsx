import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Bot, Users } from 'lucide-react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { expectStoriesAccessible } from '../../../test/a11y';
import { Avatar } from './avatar';
import { AvatarGroup } from './avatar-group';
import * as stories from './avatar.stories';

// Parts of the definition of done that do not apply: an avatar and its group are
// not interactive and hold no state, so there is no keyboard, focus, target size,
// controlled value, form or disabled state to check. Nothing is announced on its
// own: a change of members is for whoever makes it to say.
it('has accessible stories', () => expectStoriesAccessible(stories));

/** jsdom loads no images: this one says it has at once. */
class LoadedImage {
  complete = true;
  naturalWidth = 72;
  src = '';
}

describe('Avatar', () => {
  beforeEach(() => {
    vi.stubGlobal('Image', LoadedImage);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows initials in grey, XS by default', () => {
    render(<Avatar initials="AK" data-testid="avatar" />);
    expect(screen.getByTestId('avatar')).toHaveTextContent('AK');
    expect(screen.getByTestId('avatar')).toHaveClass('size-5', 'bg-neutral-soft', 'text-text');
  });

  it.each([
    ['sm', 'size-6'],
    ['md', 'size-8'],
    ['lg', 'size-10'],
    ['xl', 'size-14'],
    ['2xl', 'size-18'],
  ] as const)('sizes %s', (size, expected) => {
    render(<Avatar size={size} data-testid="avatar" />);
    expect(screen.getByTestId('avatar')).toHaveClass(expected);
  });

  it.each([
    ['an icon', {}],
    ['a picture still to come', { src: '/anna.png' }],
  ])('is grey with %s too', (_, props) => {
    render(<Avatar {...props} data-testid="avatar" />);
    expect(screen.getByTestId('avatar')).toHaveClass('bg-neutral-soft');
  });

  it('takes a colour', () => {
    render(<Avatar initials="MN" color="violet" data-testid="avatar" />);
    expect(screen.getByTestId('avatar')).toHaveClass(
      'bg-avatar-violet-bg',
      'text-avatar-violet-fg',
    );
    expect(screen.getByTestId('avatar')).not.toHaveClass('bg-neutral-soft');
  });

  it('falls back to a user icon', () => {
    const { container } = render(<Avatar />);
    expect(container.querySelector('.lucide-user')).toBeInTheDocument();
  });

  it('is an image with a name, and says the status', () => {
    render(<Avatar alt="Anna Kowalska" initials="AK" status="online" />);
    expect(screen.getByRole('img', { name: 'Anna Kowalska, Online' })).toBeInTheDocument();
    expect(screen.getByText('AK').closest('[aria-hidden]')).not.toBeNull();
  });

  it.each([
    ['next to a written name', {}],
    ['marked as decoration', { alt: '' }],
  ])('does not read the initials when %s', (_, props) => {
    render(
      <button type="button">
        <Avatar initials="AK" {...props} />
        Anna Kowalska
      </button>,
    );
    expect(screen.getByRole('button')).toHaveAccessibleName('Anna Kowalska');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('reads the initials in a group, where nothing else names the person', () => {
    render(
      <AvatarGroup>
        <Avatar initials="AK" />
        <Avatar initials="MN" alt="" />
        <Avatar initials="+5" alt="5 more" />
      </AvatarGroup>,
    );
    expect(screen.getByText('AK').closest('[aria-hidden]')).toBeNull();
    expect(screen.getByText('MN').closest('[aria-hidden]')).not.toBeNull();
    expect(screen.getByRole('img', { name: '5 more' })).toBeInTheDocument();
  });

  it('keeps naming a member of a group under a loaded picture', async () => {
    const { container } = render(
      <AvatarGroup>
        <Avatar initials="AK" src="/anna.png" />
      </AvatarGroup>,
    );
    await waitFor(() => expect(container.querySelector('img')).toBeInTheDocument());
    expect(screen.getByText('AK').closest('[aria-hidden]')).toBeNull();
  });

  it('reads initials and a count left to right in a right-to-left page', () => {
    render(<Avatar initials="+5" />);
    expect(screen.getByText('+5')).toHaveAttribute('dir', 'auto');
  });

  it('gives an icon no direction of its own', () => {
    const { container } = render(<Avatar />);
    expect(container.querySelector('[data-layer]')).not.toHaveAttribute('dir');
  });

  it('takes a new icon as new content', async () => {
    const { container, rerender } = render(<Avatar icon={<Bot />} />);
    rerender(<Avatar icon={<Users />} />);
    await waitFor(() => expect(container.querySelectorAll('[data-layer]')).toHaveLength(1));
    expect(container.querySelector('[data-layer=":icon:Users"] .lucide-users')).toBeInTheDocument();
  });

  it('keeps one layer for an icon whose component is new on every render', () => {
    const icon = () => {
      const Inline = () => <svg />;
      return <Inline />;
    };
    const { container, rerender } = render(<Avatar icon={icon()} />);
    rerender(<Avatar icon={icon()} />);
    expect(container.querySelectorAll('[data-layer]')).toHaveLength(1);
  });

  it('does not show a kept picture before it has loaded', () => {
    const { container } = render(<Avatar src="/anna.png" imageProps={{ keepMounted: true }} />);
    expect(container.querySelector('img')).toHaveClass(
      'data-loading:opacity-0',
      'data-error:opacity-0',
    );
  });

  it('shows the icon for empty initials', () => {
    const { container } = render(<Avatar initials="" data-testid="avatar" />);
    expect(container.querySelector('.lucide-user')).toBeInTheDocument();
    expect(screen.getByTestId('avatar')).toHaveClass('text-text-muted');
  });

  it('replaces its content when the initials change', async () => {
    const { rerender } = render(<Avatar initials="+5" data-testid="avatar" />);
    rerender(<Avatar initials="+6" data-testid="avatar" />);
    await waitFor(() => expect(screen.getByTestId('avatar')).toHaveTextContent(/^\+6$/));
    rerender(<Avatar initials="+5" data-testid="avatar" />);
    await waitFor(() => expect(screen.getByTestId('avatar')).toHaveTextContent(/^\+5$/));
  });

  it('passes the ref and attributes on to its element', () => {
    const ref = vi.fn();
    const onClick = vi.fn();
    render(
      <Avatar
        ref={ref}
        id="anna"
        className="ms-4"
        style={{ opacity: 0.5 }}
        data-testid="avatar"
        aria-describedby="note"
        onClick={onClick}
      />,
    );
    const avatar = screen.getByTestId('avatar');
    expect(ref).toHaveBeenCalledWith(avatar);
    expect(avatar).toHaveAttribute('id', 'anna');
    expect(avatar).toHaveAttribute('aria-describedby', 'note');
    expect(avatar).toHaveClass('ms-4', 'size-5');
    expect(avatar).toHaveStyle({ opacity: '0.5' });
    fireEvent.click(avatar);
    expect(onClick).toHaveBeenCalled();
  });

  it('tells about the loading of its picture, and only when it has one', async () => {
    const onLoadingStatusChange = vi.fn();
    const imageProps = { onLoadingStatusChange };
    const { rerender } = render(<Avatar imageProps={imageProps} />);
    expect(onLoadingStatusChange).not.toHaveBeenCalled();
    rerender(<Avatar imageProps={imageProps} src="/anna.png" />);
    await waitFor(() => expect(onLoadingStatusChange).toHaveBeenLastCalledWith('loaded'));
  });

  it('swaps one picture for another', async () => {
    const { container, rerender } = render(<Avatar initials="AK" src="/anna.png" />);
    rerender(<Avatar initials="AK" src="/marek.png" />);
    await waitFor(() => expect(container.querySelectorAll('img')).toHaveLength(1));
    expect(container.querySelector('img')).toHaveAttribute('src', '/marek.png');
    expect(screen.getByText('AK').parentElement).toHaveClass('opacity-0');

    rerender(<Avatar initials="AK" src="/anna.png" />);
    await waitFor(() =>
      expect(container.querySelector('img')).toHaveAttribute('src', '/anna.png'),
    );
    expect(screen.getByText('AK').parentElement).toHaveClass('opacity-0');
  });

  it.each([
    ['online', 'Online'],
    ['away', 'Away'],
    ['busy', 'Busy'],
    ['offline', 'Offline'],
  ] as const)('shows and says the status %s', (status, label) => {
    render(<Avatar alt="Anna Kowalska" initials="AK" status={status} />);
    const avatar = screen.getByRole('img', { name: `Anna Kowalska, ${label}` });
    const dot = avatar.querySelector('[data-slot=avatar-status]');
    expect(dot).toHaveAttribute('data-status', status);
  });

  it('takes its own words for a status, and follows the status', () => {
    const { rerender } = render(
      <Avatar alt="Anna" status="busy" statusLabel="W spotkaniu" initials="AK" />,
    );
    expect(screen.getByRole('img', { name: 'Anna, W spotkaniu' })).toBeInTheDocument();
    rerender(<Avatar alt="Anna" status="offline" initials="AK" />);
    expect(screen.getByRole('img', { name: 'Anna, Offline' })).toBeInTheDocument();
  });

  it('says the status without a name too', () => {
    render(<Avatar initials="AK" status="online" statusLabel="Away" />);
    expect(screen.getByText('Away')).toHaveClass('sr-only');
  });

  it('removes the status dot when the status ends', async () => {
    const { rerender } = render(<Avatar initials="AK" status="online" />);
    rerender(<Avatar initials="AK" />);
    await waitFor(() => expect(screen.queryByText('Online')).not.toBeInTheDocument());
  });

  it('fades the initials out under a loaded picture, and back in when it is gone', async () => {
    const { container, rerender } = render(<Avatar initials="AK" src="/anna.png" />);
    await waitFor(() => expect(container.querySelector('img')).toHaveAttribute('src', '/anna.png'));
    expect(screen.getByText('AK').parentElement).toHaveClass('opacity-0', 'motion-fade');

    rerender(<Avatar initials="AK" />);
    await waitFor(() => expect(container.querySelector('img')).not.toBeInTheDocument());
    expect(screen.getByText('AK').parentElement).not.toHaveClass('opacity-0');
  });
});

describe('AvatarGroup', () => {
  it('gives its size and a ring to the avatars', () => {
    render(
      <AvatarGroup aria-label="Members">
        <Avatar initials="AK" data-testid="a" />
        <Avatar initials="MN" size="lg" data-testid="b" />
      </AvatarGroup>,
    );
    expect(screen.getByRole('group', { name: 'Members' })).toBeInTheDocument();
    expect(screen.getByTestId('a')).toHaveClass('size-8', 'after:border-surface');
    expect(screen.getByTestId('b')).toHaveClass('size-10');
  });

  it('passes the ref and attributes on to its row', () => {
    const object = { current: null as HTMLDivElement | null };
    const cleanup = vi.fn();
    const callback = vi.fn(() => cleanup);
    const onClick = vi.fn();
    const { rerender, unmount } = render(
      <AvatarGroup
        ref={object}
        id="members"
        className="ms-4"
        style={{ opacity: 0.5 }}
        data-testid="group"
        onClick={onClick}
      />,
    );
    const row = screen.getByTestId('group');
    expect(object.current).toBe(row);
    expect(row).toHaveAttribute('id', 'members');
    expect(row).toHaveClass('ms-4', 'flex');
    expect(row).toHaveStyle({ opacity: '0.5' });
    fireEvent.click(row);
    expect(onClick).toHaveBeenCalled();

    rerender(<AvatarGroup ref={callback} data-testid="group" />);
    expect(callback).toHaveBeenCalledWith(row);
    expect(object.current).toBeNull();
    unmount();
    expect(cleanup).toHaveBeenCalled();
  });

  it.each([0, 1, 200])('holds %i members', (count) => {
    render(
      <AvatarGroup aria-label="Members">
        {Array.from({ length: count }, (_, index) => (
          <Avatar key={index} initials={String(index)} />
        ))}
      </AvatarGroup>,
    );
    expect(screen.getByRole('group').children).toHaveLength(count);
  });

  it('keeps its members and their content in Strict Mode', async () => {
    const group = (members: string[]) => (
      <StrictMode>
        <AvatarGroup aria-label="Members">
          {members.map((initials) => (
            <Avatar key={initials} initials={initials} />
          ))}
        </AvatarGroup>
      </StrictMode>
    );
    const { rerender } = render(group(['AK']));
    rerender(group(['AK', 'MN']));
    rerender(group(['MN']));
    await waitFor(() => expect(screen.getByRole('group')).toHaveTextContent(/^MN$/));
  });

  it('adds and removes members', async () => {
    const group = (members: string[]) => (
      <AvatarGroup>
        {members.map((initials) => (
          <Avatar key={initials} initials={initials} />
        ))}
      </AvatarGroup>
    );
    const { rerender } = render(group(['AK', 'MN']));
    rerender(group(['MN', 'JS']));
    await waitFor(() => expect(screen.queryByText('AK')).not.toBeInTheDocument());
    expect(screen.getByRole('group')).toHaveTextContent('MNJS');
  });
});

describe('AvatarGroup motion', () => {
  const calls: { element: Element; keyframes: Keyframe[] }[] = [];
  const animate = Element.prototype.animate;

  beforeEach(() => {
    calls.length = 0;
    // jsdom animates nothing: record what would run, and never finish it.
    Element.prototype.animate = function (this: Element, keyframes: Keyframe[]) {
      calls.push({ element: this, keyframes });
      return {
        playState: 'running',
        finished: new Promise(() => {}),
        cancel: () => {},
      } as unknown as Animation;
    } as typeof animate;
  });
  afterEach(() => {
    Element.prototype.animate = animate;
  });

  const group = (members: string[]) => (
    <AvatarGroup aria-label="Members">
      {members.map((initials) => (
        <Avatar key={initials} initials={initials} data-testid={initials} />
      ))}
    </AvatarGroup>
  );

  it('fades a new member in as it slides and grows, without changing its width', () => {
    const { rerender } = render(group(['AK']));
    expect(calls).toHaveLength(0);
    rerender(group(['AK', 'MN']));
    const enter = calls.find((call) => call.element === screen.getByTestId('MN'));
    expect(enter?.keyframes[0]).toMatchObject({ opacity: 0 });
    expect(enter?.keyframes[0]?.transform).toContain('scale(0.8)');
    expect(enter?.keyframes[1]).toMatchObject({ transform: 'none' });
    expect(calls.flatMap((call) => call.keyframes).some((frame) => 'marginInlineEnd' in frame)).toBe(
      false,
    );
  });

  it('fades a member back in from where its leaving had got to', () => {
    const { rerender } = render(group(['AK', 'MN']));
    rerender(group(['AK']));
    const before = calls.length;
    rerender(group(['AK', 'MN']));
    const back = calls
      .slice(before)
      .find((call) => call.element === screen.getByTestId('MN'))?.keyframes;
    expect(back?.[0]).toHaveProperty('opacity');
    expect(back?.[1]).toMatchObject({ transform: 'none' });
  });

  it('unmounts in the middle of a change', () => {
    const { rerender, unmount } = render(group(['AK', 'MN']));
    rerender(group(['AK']));
    expect(unmount).not.toThrow();
  });

  it('animates a wrapped member by its wrapper', () => {
    const linked = (names: string[]) => (
      <AvatarGroup aria-label="Members">
        {names.map((initials) => (
          <a key={initials} href={`#${initials}`} data-testid={initials}>
            <Avatar initials={initials} />
          </a>
        ))}
      </AvatarGroup>
    );
    const { rerender } = render(linked(['AK', 'MN']));
    rerender(linked(['AK']));
    const leaving = screen.getByTestId('MN');
    expect(leaving).toHaveAttribute('data-exiting');
    expect(calls.some((call) => call.element === leaving)).toBe(true);
    rerender(linked(['AK', 'MN', 'JS']));
    expect(leaving).not.toHaveAttribute('data-exiting');
    expect(calls.some((call) => call.element === screen.getByTestId('JS'))).toBe(true);
  });

  it('takes a leaving member out of the row, and puts it back if it returns', () => {
    const { rerender } = render(group(['AK', 'MN']));
    rerender(group(['AK']));
    const leaving = screen.getByTestId('MN');
    expect(leaving).toHaveAttribute('data-exiting');
    expect(leaving).toHaveAttribute('aria-hidden', 'true');
    expect(leaving).toHaveStyle({ position: 'absolute' });

    rerender(group(['AK', 'MN']));
    expect(leaving).not.toHaveAttribute('data-exiting');
    expect(leaving).not.toHaveAttribute('aria-hidden');
    expect(leaving.style.position).toBe('');
  });
});
