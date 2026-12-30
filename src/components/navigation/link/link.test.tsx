import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, type ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Link } from './link';
import { linkVariants } from './link-variants';
import * as stories from './link.stories';

// Of the definition of done (docs/quality.md), these do not apply: a link holds
// no state, opens nothing, is no form control, announces nothing and nothing in
// it appears or disappears; a disabled one is out of the Tab order, as a
// disabled button is.
const link = (name: string | RegExp = 'Docs') => screen.getByRole('link', { name });

describe('Link', () => {
  it('is a link, in the accent colour by default', () => {
    render(<Link href="/docs">Docs</Link>);
    expect(link()).toHaveAttribute('href', '/docs');
    expect(link()).toHaveClass('text-accent');
    expect(link()).not.toHaveAttribute('target');
    expect(link()).not.toHaveAttribute('rel');
    expect(link().querySelector('svg')).toBeNull();
  });

  it('turns accent only under the pointer when quiet', () => {
    render(
      <Link href="/docs" variant="quiet">
        Docs
      </Link>,
    );
    expect(link()).toHaveClass('text-text', 'not-aria-disabled:hover:text-accent');
  });

  it('opens an external one in a new tab and says so', () => {
    const { rerender } = render(
      <Link href="https://example.com" variant="external">
        Docs
      </Link>,
    );
    expect(link('Docs (opens in a new tab)')).toHaveAttribute('target', '_blank');
    expect(link(/Docs/)).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link(/Docs/).querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    rerender(
      <Link href="https://example.com" variant="external" newTabLabel="nowa karta">
        Docs
      </Link>,
    );
    expect(link('Docs (nowa karta)')).toBeInTheDocument();
    rerender(
      <Link href="https://example.com" variant="external" newTabLabel="">
        Docs
      </Link>,
    );
    expect(link('Docs')).toBeInTheDocument();
  });

  it('lets target and rel be chosen', () => {
    const { rerender } = render(
      <Link href="https://example.com" variant="external" target="_self">
        Docs
      </Link>,
    );
    expect(link()).toHaveAttribute('target', '_self');
    expect(link()).not.toHaveAttribute('rel');
    rerender(
      <Link href="https://example.com" target="_blank" rel="me">
        Docs
      </Link>,
    );
    expect(link(/Docs/)).toHaveAttribute('rel', 'me');
    expect(link('Docs (opens in a new tab)')).toBeInTheDocument();
  });

  it('takes a router link through render', async () => {
    const onClick = vi.fn();
    const RouterLink = ({ to, ...props }: ComponentProps<'a'> & { to: string }) => (
      <a {...props} data-router="" href={to} />
    );
    render(
      <Link
        variant="arrow"
        render={<RouterLink to="/docs" />}
        onClick={(event) => {
          event.preventDefault();
          onClick();
        }}
      >
        Docs
      </Link>,
    );
    expect(link()).toHaveAttribute('data-router');
    expect(link()).toHaveAttribute('href', '/docs');
    expect(link()).toHaveClass('text-accent', 'rounded-control-sm');
    expect(link().querySelector('svg')).not.toBeNull();
    await userEvent.click(link());
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('leads nowhere when disabled, router link or not', async () => {
    const onClick = vi.fn();
    render(
      <>
        <Link
          href="/docs"
          variant="external"
          disabled
          onClick={onClick}
          render={<a href="/other" data-router="" />}
        >
          Docs
        </Link>
        <button type="button">After</button>
      </>,
    );
    expect(link()).toHaveAttribute('aria-disabled', 'true');
    expect(link()).not.toHaveAttribute('href');
    expect(link()).not.toHaveAttribute('target');
    expect(link()).not.toHaveAttribute('data-router');
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    fireEvent(link(), click);
    expect(click.defaultPrevented).toBe(true);
    expect(onClick).not.toHaveBeenCalled();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('forwards what it is given', () => {
    const ref = createRef<HTMLAnchorElement>();
    render(
      <Link ref={ref} href="#a" id="docs" className="mt-2" data-testid="link" aria-current="page">
        Docs
      </Link>,
    );
    expect(ref.current).toBe(link());
    expect(link()).toHaveAttribute('id', 'docs');
    expect(link()).toHaveAttribute('data-testid', 'link');
    expect(link()).toHaveAttribute('aria-current', 'page');
    expect(link()).toHaveClass('mt-2', 'inline-flex');
  });

  it('keeps the spaces between the parts of its label', () => {
    render(
      <Link href="#a">
        Read <code>the</code> docs
      </Link>,
    );
    expect(link('Read the docs').firstElementChild).toHaveTextContent('Read the docs');
  });

  it('gives its look to another element', () => {
    expect(linkVariants()).toContain('text-accent');
    expect(linkVariants({ variant: 'quiet' })).toContain('text-text ');
  });
});

describe('accessibility', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is accessible disabled and external', async () => {
    render(
      <>
        <Link href="#a" disabled>
          Docs
        </Link>
        <Link href="#b" variant="external">
          GitHub
        </Link>
      </>,
    );
    await expectNoA11yViolations();
  });
});
