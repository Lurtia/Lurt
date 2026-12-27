import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { House, Plus, User } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';

import {
  BottomNavigation,
  BottomNavigationAction,
  BottomNavigationItem,
  type BottomNavigationProps,
} from './bottom-navigation';

const Example = (props: BottomNavigationProps) => (
  <BottomNavigation defaultValue="Home" {...props}>
    <BottomNavigationItem icon={<House />}>Home</BottomNavigationItem>
    <BottomNavigationItem icon={<User />}>Profile</BottomNavigationItem>
  </BottomNavigation>
);

const item = (name: string) => screen.getByRole('button', { name });

describe('BottomNavigation', () => {
  it('is a navigation landmark with the active item current', () => {
    render(<Example />);
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    expect(item('Home')).toHaveAttribute('aria-current', 'page');
    expect(item('Profile')).not.toHaveAttribute('aria-current');
  });

  it('moves on click and by keyboard', async () => {
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    await userEvent.click(item('Profile'));
    expect(item('Profile')).toHaveAttribute('aria-current', 'page');
    await userEvent.tab({ shift: true });
    await userEvent.keyboard('{Enter}');
    expect(item('Home')).toHaveAttribute('aria-current', 'page');
    expect(onValueChange.mock.calls).toEqual([['Profile'], ['Home']]);
  });

  it('follows a controlled value', async () => {
    render(<Example value="Home" />);
    await userEvent.click(item('Profile'));
    expect(item('Home')).toHaveAttribute('aria-current', 'page');
  });

  it('is made of links when items have an href', () => {
    render(
      <BottomNavigation value="/me">
        <BottomNavigationItem href="/me" icon={<User />}>
          Profile
        </BottomNavigationItem>
      </BottomNavigation>,
    );
    expect(screen.getByRole('link', { name: 'Profile' })).toHaveAttribute('aria-current', 'page');
  });

  it.each(['tiles', 'dock', 'line'] as const)('keeps the label as the name in %s', (variant) => {
    const { container } = render(<Example variant={variant} />);
    expect(item('Home')).toBeInTheDocument();
    expect(container.querySelectorAll('.motion-indicator')).toHaveLength(1);
    expect(screen.getByText('Home').classList.contains('sr-only')).toBe(variant === 'dock');
  });

  it.each([
    ['rounded', 'in-[li:first-child]:rounded-l-[20px]'],
    ['full', 'in-[li:first-child]:rounded-l-[30px]'],
  ] as const)('rounds the outer tiles when %s', (shape, expected) => {
    render(<Example shape={shape} />);
    expect(item('Home')).toHaveClass('rounded-[6px]', expected);
  });

  it('adds and removes the action', async () => {
    const onClick = vi.fn();
    const action = (
      <BottomNavigationAction aria-label="New" onClick={onClick}>
        <Plus />
      </BottomNavigationAction>
    );
    const { rerender } = render(<Example />);
    rerender(<Example shape="full" action={action} />);
    await userEvent.click(item('New'));
    expect(onClick).toHaveBeenCalledOnce();
    expect(item('New')).toHaveClass('size-15', 'rounded-full');
    rerender(<Example />);
    await waitFor(() => expect(screen.queryByRole('button', { name: 'New' })).toBeNull());
  });
});
