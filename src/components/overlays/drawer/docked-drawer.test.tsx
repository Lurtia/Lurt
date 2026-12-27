import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Folder, House } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';

import { DockedDrawer, DockedDrawerItem, type DockedDrawerProps } from './docked-drawer';

function Example({ onClick, ...props }: Partial<DockedDrawerProps> & { onClick?: () => void }) {
  return (
    <DockedDrawer
      aria-label="Main"
      brand={{ mark: 'L', name: 'Lurt' }}
      account={{ avatar: <span>AK</span>, name: 'Anna Kowalska' }}
      {...props}
    >
      <DockedDrawerItem icon={<House />} active>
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
});
