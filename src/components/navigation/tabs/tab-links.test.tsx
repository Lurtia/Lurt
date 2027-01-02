import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, type ComponentProps } from 'react';
import { describe, expect, it } from 'vitest';

import { expectNoA11yViolations } from '../../../test/a11y';
import { TabLink, TabLinks } from './tab-links';

function Links({ open, names = ['Overview', 'Issues'] }: { open: string; names?: string[] }) {
  return (
    <TabLinks aria-label="Project">
      {names.map((name) => (
        <TabLink key={name} href={`/${name}`} current={name === open}>
          {name}
        </TabLink>
      ))}
    </TabLinks>
  );
}

const link = (name: string) => screen.getByRole('link', { name });

/** The link of a router: its own element, with its own props. */
const RouterLink = ({ to, ...props }: ComponentProps<'a'> & { to: string }) => (
  <a data-router="" href={to} {...props} />
);

describe('TabLinks', () => {
  it('is a navigation of links, with the open one current', () => {
    render(<Links open="Issues" />);
    expect(screen.getByRole('navigation', { name: 'Project' })).toBeInTheDocument();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(link('Issues')).toHaveAttribute('aria-current', 'page');
    expect(link('Issues')).toHaveAttribute('href', '/Issues');
    expect(link('Overview')).not.toHaveAttribute('aria-current');
  });

  it('moves the current page', () => {
    const { rerender } = render(<Links open="Issues" />);
    rerender(<Links open="Overview" />);
    expect(link('Overview')).toHaveAttribute('aria-current', 'page');
    expect(link('Issues')).not.toHaveAttribute('aria-current');
  });

  it('keeps every link a Tab stop', async () => {
    const user = userEvent.setup();
    render(<Links open="Issues" />);
    await user.tab();
    expect(link('Overview')).toHaveFocus();
    await user.tab();
    expect(link('Issues')).toHaveFocus();
  });

  it('adds and removes links', () => {
    const { rerender } = render(<Links open="Overview" />);
    rerender(<Links open="Overview" names={['Overview', 'Issues', 'Billing']} />);
    expect(link('Billing')).toBeInTheDocument();
    // Without animations a removed link is gone at once.
    rerender(<Links open="Overview" names={['Overview']} />);
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });

  it('renders the link of a router, which keeps its own aria-current', () => {
    const nav = createRef<HTMLElement>();
    const anchor = createRef<HTMLAnchorElement>();
    render(
      <TabLinks aria-label="Project" ref={nav} className="w-full" variant="pill">
        <TabLink ref={anchor} render={<RouterLink to="/issues" aria-current="page" />}>
          Issues
        </TabLink>
      </TabLinks>,
    );
    expect(nav.current).toBe(screen.getByRole('navigation'));
    expect(nav.current).toHaveClass('w-full');
    expect(anchor.current).toBe(link('Issues'));
    expect(anchor.current).toHaveAttribute('data-router');
    expect(anchor.current).toHaveAttribute('href', '/issues');
    expect(anchor.current).toHaveAttribute('aria-current', 'page');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<Links open="Issues" />);
    await expectNoA11yViolations(container);
  });
});
