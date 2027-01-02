import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ArrowRight, Plus } from 'lucide-react';
import { createRef, StrictMode, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Button } from './button';
import * as stories from './button.stories';

// Button holds no state of its own (`loading` and `disabled` are the parent's),
// so there is no controlled and uncontrolled pair to test.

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
    ['2xs', 'min-h-6', 'text-label-2xs'],
    ['xs', 'min-h-7', 'text-label-xs'],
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
    ['ghost-neutral', 'text-text-muted'],
    ['ghost-danger', 'text-danger'],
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
      <Button leadingIcon={<Plus />} trailingIcon={<ArrowRight />}>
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
      <Button loading leadingIcon={<Plus />}>
        Save
      </Button>,
    );
    const [icon, spinner] = [...screen.getByRole('button').querySelectorAll('.motion-swap:not([data-icon-layer])')];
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

describe('Button forwarding', () => {
  it('passes ref, attributes and handlers to the button', async () => {
    const ref = createRef<HTMLButtonElement>();
    const handlers = { onClick: vi.fn(), onKeyDown: vi.fn(), onFocus: vi.fn() };
    render(
      <Button
        ref={ref}
        id="save"
        style={{ marginTop: 4 }}
        data-track="save"
        aria-describedby="hint"
        aria-busy="true"
        {...handlers}
      >
        Save
      </Button>,
    );
    const button = screen.getByRole('button');
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(ref.current).toBe(button);
    expect(button).toHaveAttribute('id', 'save');
    expect(button).toHaveStyle({ marginTop: '4px' });
    expect(button).toHaveAttribute('data-track', 'save');
    expect(button).toHaveAttribute('aria-describedby', 'hint');
    // The caller's aria-busy stands when the button itself is not loading.
    expect(button).toHaveAttribute('aria-busy', 'true');
    for (const handler of Object.values(handlers)) expect(handler).toHaveBeenCalled();
    expect(button).not.toHaveAttribute('loadinglabel');
  });
});

describe('Button in a form', () => {
  function Form({ loading = false, type = 'submit' as 'submit' | 'reset' }) {
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const submitter = (event.nativeEvent as SubmitEvent).submitter;
          event.currentTarget.dataset.sent = new URLSearchParams(
            new FormData(event.currentTarget, submitter) as unknown as Record<string, string>,
          ).toString();
        }}
        aria-label="Profile"
      >
        <input aria-label="Name" name="name" defaultValue="Ada" />
        <Button type={type} name="intent" value="save" loading={loading}>
          Save
        </Button>
      </form>
    );
  }

  it('submits with its name and value', async () => {
    render(<Form />);
    await userEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('form').dataset.sent).toBe('name=Ada&intent=save');
  });

  it('is not submitted by Enter in a field while loading', async () => {
    render(<Form loading />);
    await userEvent.type(screen.getByRole('textbox'), '{Enter}');
    expect(screen.getByRole('form').dataset.sent).toBeUndefined();
  });

  it('resets its form, but not while loading', async () => {
    const { rerender } = render(<Form type="reset" loading />);
    const input = screen.getByRole('textbox');
    await userEvent.type(input, ' Lovelace');
    await userEvent.click(screen.getByRole('button'));
    expect(input).toHaveValue('Ada Lovelace');

    rerender(<Form type="reset" />);
    await userEvent.click(screen.getByRole('button'));
    expect(input).toHaveValue('Ada');
  });
});

describe('Button announcing that it is loading', () => {
  // Regions of earlier tests are still waiting to be removed.
  beforeEach(() => document.body.replaceChildren());
  afterEach(() => vi.useRealTimers());

  const regions = () => screen.queryAllByRole('status').map((region) => region.textContent);
  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  it('says it once each time loading starts, then clears up', () => {
    vi.useFakeTimers();
    const { rerender } = render(<Button>Save</Button>, { wrapper: StrictMode });
    rerender(<Button loading>Save</Button>);
    // The region is there before its text, or it is not read.
    expect(regions()).toEqual(['']);
    wait(200);
    expect(regions()).toEqual(['Loading']);
    rerender(<Button loading>Saving</Button>);
    expect(regions()).toEqual(['Loading']);
    wait(5000);
    expect(regions()).toEqual([]);

    rerender(<Button>Save</Button>);
    rerender(<Button loading loadingLabel="Speichern">Save</Button>);
    wait(200);
    expect(regions()).toEqual(['Speichern']);
    wait(5000);
  });

  it('keeps out of the button name', () => {
    vi.useFakeTimers();
    const { rerender } = render(<Button>Save</Button>);
    rerender(<Button loading>Save</Button>);
    wait(200);
    expect(screen.getByRole('button')).toHaveAccessibleName('Save');
    wait(5000);
  });

  it('says nothing for a button that starts out loading, or with an empty label', () => {
    const { rerender } = render(<Button loading>Save</Button>, { wrapper: StrictMode });
    expect(regions()).toEqual([]);
    rerender(<Button loadingLabel="">Save</Button>);
    rerender(
      <Button loading loadingLabel="">
        Save
      </Button>,
    );
    expect(regions()).toEqual([]);
  });

  it('speaks inside the dialog the button is in, which may be modal', () => {
    vi.useFakeTimers();
    const dialog = (loading: boolean) => (
      <div role="dialog" aria-label="Edit">
        <div>
          <Button loading={loading}>Save</Button>
        </div>
      </div>
    );
    const { rerender } = render(dialog(false));
    rerender(dialog(true));
    wait(200);
    expect(screen.getByRole('dialog')).toContainElement(screen.getByRole('status'));
    wait(5000);
  });

  // Tailwind's space-* and divide-* style every child but the last.
  it('leaves the last child of the dialog last', () => {
    vi.useFakeTimers();
    const dialog = (loading: boolean) => (
      <div role="dialog" aria-label="Edit">
        <p>Name</p>
        <Button loading={loading}>Save</Button>
      </div>
    );
    const { rerender } = render(dialog(false));
    const last = screen.getByRole('button');
    rerender(dialog(true));
    expect(screen.getByRole('dialog').lastElementChild).toBe(last);
    wait(5000);
  });
});

describe('Button swapping icons', () => {
  const layers = (button: HTMLElement) =>
    [...button.querySelectorAll('[data-icon-layer]')].map((layer) => [
      icons(layer as HTMLElement)[0],
      layer.hasAttribute('inert'),
    ]);

  // Holds the old icon's exit open, as a running transition does in a browser.
  beforeEach(() => {
    Element.prototype.getAnimations = () => [
      {
        effect: { getComputedTiming: () => ({ endTime: 180 }) },
        finished: new Promise(() => {}),
      } as unknown as Animation,
    ];
  });
  afterEach(() => {
    delete (Element.prototype as Partial<Element>).getAnimations;
  });

  it.each(['leadingIcon', 'trailingIcon'] as const)('fades from one %s to the next', (slot) => {
    const { rerender } = render(<Button {...{ [slot]: <Plus /> }}>Copy</Button>);
    rerender(<Button {...{ [slot]: <ArrowRight /> }}>Copy</Button>);
    expect(layers(screen.getByRole('button'))).toEqual(
      expect.arrayContaining([
        ['plus', true],
        ['arrow-right', false],
      ]),
    );
  });

  it('tells two icons of the same component apart by their keys', () => {
    const icon = (name: string) => <svg key={name} data-name={name} />;
    const { rerender } = render(<Button leadingIcon={icon('play')}>Play</Button>);
    rerender(<Button leadingIcon={icon('pause')}>Play</Button>);
    expect(screen.getByRole('button').querySelectorAll('svg')).toHaveLength(2);
  });

  it('keeps one icon that only changes its props', () => {
    const { rerender } = render(<Button leadingIcon={<Plus />}>Add</Button>);
    rerender(<Button leadingIcon={<Plus strokeWidth={3} />}>Add</Button>);
    expect(screen.getByRole('button').querySelectorAll('svg')).toHaveLength(1);
  });
});

describe('Button edge cases', () => {
  it('runs once when activated twice and the handler starts loading', async () => {
    const onClick = vi.fn();
    function Saving() {
      const [loading, setLoading] = useState(false);
      return (
        <Button
          loading={loading}
          onClick={() => {
            onClick();
            setLoading(true);
          }}
        >
          Save
        </Button>
      );
    }
    render(<Saving />);
    await userEvent.dblClick(screen.getByRole('button'));
    await userEvent.keyboard('{Enter} ');
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('unmounts in the middle of a change', () => {
    const { rerender, unmount } = render(<Button trailingIcon={<ArrowRight />}>Save</Button>);
    rerender(<Button loading>Save</Button>);
    expect(unmount).not.toThrow();
  });

  it('lets only a very long word break', () => {
    const { rerender } = render(<Button>Save the notification settings</Button>);
    const button = screen.getByRole('button');
    expect(button).not.toHaveClass('wrap-anywhere');

    rerender(<Button>{['Open ', 'https://example.com/a/very/long/address']}</Button>);
    expect(button).toHaveClass('wrap-anywhere');
  });

  it('closes no gap for a spinner that is alone', () => {
    render(<Button loading />);
    const slot = screen.getByRole('button').firstElementChild as HTMLElement;
    expect(slot.style.getPropertyValue('--collapse-gap')).toBe('0px');
  });

  it('removes the right icon once it has left', async () => {
    const { rerender } = render(<Button trailingIcon={<ArrowRight />}>Next</Button>);
    rerender(<Button>Next</Button>);
    await waitFor(() => expect(icons(screen.getByRole('button'))).toEqual([]));
  });

  it('has no spinner until it loads', () => {
    render(<Button leadingIcon={<Plus />}>Save</Button>);
    expect(icons(screen.getByRole('button'))).toEqual(['plus']);
  });

  it('is accessible in its stories, loading and disabled', async () => {
    await expectStoriesAccessible(stories);
    render(
      <>
        <Button loading>Save</Button>
        <Button disabled focusableWhenDisabled>
          Send
        </Button>
      </>,
    );
    await expectNoA11yViolations();
  });
});
