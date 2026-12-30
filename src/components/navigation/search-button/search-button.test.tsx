import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { CommandPalette } from '../../overlays/command-palette';
import { SearchButton } from './search-button';
import * as stories from './search-button.stories';

// Of the definition of done (docs/quality.md), these do not apply: it opens
// nothing of its own, so no Escape or focus trap, holds no state, is no form
// control and neither loads nor has an error.
const search = (name = 'Search projects') => screen.getByRole('button', { name });

describe('SearchButton', () => {
  it('is a button named by its text, not by its shortcut', async () => {
    const onClick = vi.fn();
    render(
      <SearchButton shortcut="⌘K" onClick={onClick}>
        Search projects
      </SearchButton>,
    );
    expect(search()).toHaveAttribute('type', 'button');
    expect(search()).toHaveTextContent('Search projects⌘K');
    expect(search().querySelector('kbd')).toHaveTextContent('⌘K');
    await userEvent.click(search());
    search().focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it('is named Search, with a magnifier, and has no chip by default', () => {
    render(<SearchButton />);
    expect(search('Search').querySelector('svg')).not.toBeNull();
    expect(search('Search').querySelector('kbd')).toBeNull();
  });

  it('keeps the shortcut on the chip while it fades out', async () => {
    const { rerender } = render(<SearchButton shortcut="⌘K" />);
    rerender(<SearchButton shortcut="Ctrl K" />);
    expect(search('Search').querySelector('kbd')).toHaveTextContent('Ctrl K');
    rerender(<SearchButton />);
    await waitFor(() => expect(search('Search').querySelector('kbd')).toBeNull());
  });

  it('collapses below sm unless told otherwise', () => {
    const { rerender } = render(<SearchButton />);
    expect(search('Search')).toHaveClass('w-90', 'max-sm:w-11');
    rerender(<SearchButton collapseBelow="lg" />);
    expect(search('Search')).toHaveClass('max-lg:w-11');
    expect(search('Search')).not.toHaveClass('max-sm:w-11');
    rerender(<SearchButton collapseBelow={false} />);
    expect(search('Search').className).not.toMatch(/max-(sm|md|lg):/);
  });

  it('forwards what it is given', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <SearchButton
        ref={ref}
        id="find"
        className="w-full"
        data-testid="find"
        aria-keyshortcuts="Meta+K Control+K"
        icon={<svg data-testid="own-icon" />}
      >
        Search projects
      </SearchButton>,
    );
    expect(ref.current).toBe(search());
    expect(search()).toHaveAttribute('id', 'find');
    expect(search()).toHaveAttribute('aria-keyshortcuts', 'Meta+K Control+K');
    expect(search()).toHaveClass('w-full');
    expect(search()).not.toHaveClass('w-90');
    expect(screen.getByTestId('own-icon')).toBeInTheDocument();
  });

  it('can be disabled', async () => {
    const onClick = vi.fn();
    render(
      <SearchButton disabled onClick={onClick}>
        Search projects
      </SearchButton>,
    );
    expect(search()).toBeDisabled();
    await userEvent.click(search());
    expect(onClick).not.toHaveBeenCalled();
  });

  it('can be another element', () => {
    render(<SearchButton render={<a href="/search" />}>Search projects</SearchButton>);
    const link = screen.getByRole('link', { name: 'Search projects' });
    expect(link).toHaveAttribute('href', '/search');
    expect(link).not.toHaveAttribute('type');
  });

  it('opens a CommandPalette as its trigger, and gets focus back', async () => {
    render(
      <CommandPalette
        commands={[{ value: 'new', label: 'New project' }]}
        trigger={<SearchButton shortcut="⌘K">Search projects</SearchButton>}
      />,
    );
    await userEvent.click(search());
    await screen.findByRole('dialog');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(search()).toHaveFocus());
  });
});

describe('accessibility', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is accessible disabled', async () => {
    render(<SearchButton disabled />);
    await expectNoA11yViolations();
  });
});
