import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ArrowRight, Plus } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';

import { Button } from './button';

const icons = (element: HTMLElement) =>
  [...element.querySelectorAll('svg')].map(
    (svg) => svg.getAttribute('class')?.match(/lucide-([a-z-]+)/)?.[1],
  );

describe('Button', () => {
  it('is a button that does not submit by default', () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('type', 'button');
  });

  it('defaults to the primary SM variant', () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole('button')).toHaveClass('bg-accent', 'min-h-8', 'text-label-sm');
  });

  it.each([
    ['sm', 'min-h-8', 'text-label-sm'],
    ['md', 'min-h-10', 'text-label-md'],
    ['lg', 'min-h-12', 'text-label-xl'],
  ] as const)('sizes %s', (size, height, text) => {
    render(<Button size={size}>Save</Button>);
    // The text style must survive next to the text colour.
    expect(screen.getByRole('button')).toHaveClass(height, text, 'text-on-accent');
  });

  it.each([
    ['primary', 'bg-accent'],
    ['secondary', 'bg-button-secondary'],
    ['outline', 'border-line-input'],
    ['ghost', 'text-accent'],
    ['soft', 'bg-accent-soft'],
    ['danger', 'bg-danger'],
  ] as const)('styles the %s variant', (variant, expected) => {
    render(<Button variant={variant}>Save</Button>);
    expect(screen.getByRole('button')).toHaveClass(expected, 'motion-state');
  });

  it.each(['ghost', 'soft'] as const)('keeps %s blue under the pointer', (variant) => {
    render(<Button variant={variant}>Save</Button>);
    const states = screen
      .getByRole('button')
      .className.split(' ')
      .filter((name) => /^not-data-disabled:(hover|active):bg-/.test(name));
    expect(states).toHaveLength(2);
    for (const state of states) expect(state).toContain('accent');
  });

  it('calls onClick', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('renders icons around the label', () => {
    render(
      <Button leftIcon={<Plus />} rightIcon={<ArrowRight />}>
        New
      </Button>,
    );
    expect(icons(screen.getByRole('button'))).toContain('plus');
    expect(icons(screen.getByRole('button'))).toContain('arrow-right');
  });

  it('cannot be clicked or focused when disabled', async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Save
      </Button>,
    );
    const button = screen.getByRole('button');
    await userEvent.click(button);
    await userEvent.tab();
    expect(button).toBeDisabled();
    expect(button).not.toHaveFocus();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('keeps focus but ignores clicks while loading', async () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Save
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Save' });
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await userEvent.click(button);
    expect(button).toHaveFocus();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveAttribute('data-loading');
    expect(onClick).not.toHaveBeenCalled();
  });

  it('does not submit its form while loading', async () => {
    const onSubmit = vi.fn();
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <Button type="submit" loading>
          Save
        </Button>
      </form>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('adds the spinner when loading starts and removes it when loading ends', async () => {
    const { rerender } = render(<Button>Save</Button>);
    const button = screen.getByRole('button');
    expect(icons(button)).toEqual([]);

    rerender(<Button loading>Save</Button>);
    expect(icons(button)).toEqual(['loader-circle']);

    rerender(<Button>Save</Button>);
    await waitFor(() => expect(icons(button)).toEqual([]));
  });

  it('swaps the left icon for the spinner in the same slot', () => {
    render(
      <Button loading leftIcon={<Plus />}>
        Save
      </Button>,
    );
    const [icon, spinner] = [...screen.getByRole('button').querySelectorAll('.motion-swap')];
    expect(icon).toHaveAttribute('data-inactive');
    expect(spinner).not.toHaveAttribute('data-inactive');
    expect(spinner?.querySelector('svg')).toHaveClass('animate-spinner');
  });

  it('lets className override its classes', () => {
    render(<Button className="min-h-14 px-8">Save</Button>);
    expect(screen.getByRole('button')).toHaveClass('min-h-14', 'px-8');
    expect(screen.getByRole('button')).not.toHaveClass('min-h-8', 'px-3');
  });
});
