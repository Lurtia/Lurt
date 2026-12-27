import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { House } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';

import { Breadcrumb, Breadcrumbs } from './breadcrumbs';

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
    expect(screen.getByText('Here')).not.toHaveAttribute('href');
    expect(screen.getByText('Here')).toHaveAttribute('aria-current', 'page');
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

  it('keeps a leaving crumb, inert, until its exit finishes', async () => {
    let finish = () => {};
    const finished = new Promise<void>((resolve) => (finish = resolve));
    const { rerender } = render(<Path names={['Home', 'Team']} />);
    HTMLElement.prototype.getAnimations = () => [
      { finished, effect: { getComputedTiming: () => ({ endTime: 180 }) } } as unknown as Animation,
    ];
    rerender(<Path names={['Home']} />);
    const leaving = screen.getByText('Team').closest('li');
    expect(leaving).toHaveAttribute('data-ending-style');
    expect(leaving).toHaveAttribute('inert');

    finish();
    await waitFor(() => expect(screen.queryByText('Team')).not.toBeInTheDocument());
    delete (HTMLElement.prototype as Partial<HTMLElement>).getAnimations;
  });
});
