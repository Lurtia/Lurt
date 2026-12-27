import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Avatar } from './avatar';
import { AvatarGroup } from './avatar-group';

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
    render(<Avatar alt="Anna Kowalska" initials="AK" status />);
    expect(screen.getByRole('img', { name: 'Anna Kowalska, Online' })).toBeInTheDocument();
  });

  it('says the status without a name too', () => {
    render(<Avatar initials="AK" status statusLabel="Away" />);
    expect(screen.getByText('Away')).toHaveClass('sr-only');
  });

  it('removes the status dot when the status ends', async () => {
    const { rerender } = render(<Avatar initials="AK" status />);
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
